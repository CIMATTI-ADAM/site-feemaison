<?php

declare(strict_types=1);

ini_set('display_errors', '0');

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

// ============================================================
// 1. FONCTION DE REPONSE
// ============================================================

function respond(int $status, array $data): never
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

// ============================================================
// 2. METHODE ET FORMAT AUTORISES
// ============================================================

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');

    respond(405, [
        'error' => 'Méthode non autorisée.'
    ]);
}

$contentType = $_SERVER['CONTENT_TYPE'] ?? '';

if (!str_starts_with(strtolower($contentType), 'application/json')) {
    respond(415, [
        'error' => 'Format de données non autorisé.'
    ]);
}

// ============================================================
// 3. RECUPERATION DES DONNEES
// ============================================================

try {
    $raw = file_get_contents('php://input', false, null, 0, 16385);

    if ($raw === false || strlen($raw) > 16384) {
        respond(413, [
            'error' => 'Votre message est trop volumineux.'
        ]);
    }

    $body = json_decode($raw, true);

    if (!is_array($body)) {
        respond(400, [
            'error' => 'Données invalides.'
        ]);
    }

    // ========================================================
    // 4. PROTECTION ANTI-SPAM
    // ========================================================

    if (!empty($body['website'])) {
        respond(200, ['success' => true]);
    }

    // ========================================================
    // 5. VERIFICATION DU CONSENTEMENT
    // ========================================================

    if (($body['consentement'] ?? false) !== true) {
        respond(400, [
            'error' => 'Vous devez accepter la politique de confidentialité.'
        ]);
    }

    // ========================================================
    // 6. VALIDATION DES CHAMPS
    // ========================================================

    $limits = [
        'nom' => 150,
        'prenom' => 150,
        'telephone' => 40,
        'email' => 254,
        'typeDemande' => 100,
        'sousType' => 100,
        'dateSouhaitee' => 10,
        'nombrePersonnes' => 10,
        'lieu' => 300,
        'message' => 5000
    ];

    $data = [];

    foreach ($limits as $field => $limit) {
        $value = $body[$field] ?? '';

        if (!is_string($value)) {
            respond(400, [
                'error' => 'Format de champ invalide.'
            ]);
        }

        $value = trim($value);

        if (strlen($value) > $limit) {
            respond(400, [
                'error' => "Le champ $field est trop long."
            ]);
        }

        $data[$field] = $value;
    }

    $required = [
        'nom',
        'telephone',
        'email',
        'typeDemande',
        'dateSouhaitee',
        'nombrePersonnes',
        'lieu'
    ];

    foreach ($required as $field) {
        if ($data[$field] === '') {
            respond(400, [
                'error' => "Le champ $field est obligatoire."
            ]);
        }
    }

    if (!filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
        respond(400, [
            'error' => "Format d'adresse e-mail invalide."
        ]);
    }

    $phoneRegex = '/^(?:(?:\+|00)33|0)\s*[1-9](?:[\s.-]*\d{2}){4}$/D';

    if (!preg_match($phoneRegex, $data['telephone'])) {
        respond(400, [
            'error' => 'Numéro de téléphone invalide.'
        ]);
    }

    $allowedTypes = [
        'Batchcooking',
        'Cours de cuisine',
        'Évènementiel'
    ];

    if (!in_array($data['typeDemande'], $allowedTypes, true)) {
        respond(400, [
            'error' => 'Type de demande invalide.'
        ]);
    }

    if ($data['typeDemande'] === 'Évènementiel') {
        $allowedSubTypes = [
            'Ponctuel',
            'Sur plusieurs jours'
        ];

        if (!in_array($data['sousType'], $allowedSubTypes, true)) {
            respond(400, [
                'error' => "Veuillez préciser le type d'évènementiel."
            ]);
        }
    } else {
        $data['sousType'] = '';
    }

    $date = DateTimeImmutable::createFromFormat(
        '!Y-m-d',
        $data['dateSouhaitee']
    );

    if (!$date || $date->format('Y-m-d') !== $data['dateSouhaitee']) {
        respond(400, [
            'error' => 'Date souhaitée invalide.'
        ]);
    }

    if (
        !ctype_digit($data['nombrePersonnes']) ||
        (int) $data['nombrePersonnes'] < 1
    ) {
        respond(400, [
            'error' => 'Nombre de personnes invalide.'
        ]);
    }

    // ========================================================
    // 7. CONFIGURATION PRIVEE RESEND
    // ========================================================

    $privateDir = __DIR__ . '/../private';
    $configPath = $privateDir . '/resend-config.php';

    if (!is_readable($configPath)) {
        throw new RuntimeException('Configuration inaccessible.');
    }

    $config = require $configPath;

    if (
        !is_array($config) ||
        empty($config['api_key']) ||
        empty($config['recipient']) ||
        empty($config['sender'])
    ) {
        throw new RuntimeException('Configuration incomplète.');
    }

    // ========================================================
    // 8. LIMITATION DES ENVOIS ABUSIFS
    // Maximum : 5 tentatives par adresse IP sur 15 minutes.
    // Maximum global : 30 tentatives par heure.
    // ========================================================

    $rateFile = $privateDir . '/contact-rate-limit.json';
    $handle = fopen($rateFile, 'c+');

    if ($handle === false) {
        throw new RuntimeException('Limiteur inaccessible.');
    }

    if (!flock($handle, LOCK_EX)) {
        fclose($handle);
        throw new RuntimeException('Limiteur indisponible.');
    }

    $rawHistory = stream_get_contents($handle);
    $history = json_decode($rawHistory ?: '[]', true);

    if (!is_array($history)) {
        $history = [];
    }

    $now = time();

    $ip = hash_hmac(
        'sha256',
        $_SERVER['REMOTE_ADDR'] ?? 'unknown',
        $config['api_key']
    );

    $history = array_values(array_filter(
        $history,
        static fn($entry) =>
            is_array($entry) &&
            isset($entry['time'], $entry['ip']) &&
            $entry['time'] > $now - 3600
    ));

    $recent = array_filter(
        $history,
        static fn($entry) =>
            $entry['ip'] === $ip &&
            $entry['time'] > $now - 900
    );

    if (count($recent) >= 5 || count($history) >= 30) {
        flock($handle, LOCK_UN);
        fclose($handle);

        header('Retry-After: 900');

        respond(429, [
            'error' => 'Trop de tentatives. Veuillez patienter ou nous contacter par téléphone.'
        ]);
    }

    $history[] = [
        'ip' => $ip,
        'time' => $now
    ];

    $encodedHistory = json_encode($history);

    rewind($handle);

    $saved = ftruncate($handle, 0)
        && fwrite($handle, $encodedHistory) === strlen($encodedHistory)
        && fflush($handle);

    flock($handle, LOCK_UN);
    fclose($handle);

    if (!$saved) {
        throw new RuntimeException('Limiteur non enregistré.');
    }

    // ========================================================
    // 9. CONSTRUCTION DE L'E-MAIL
    // ========================================================

    $emailSubject =
        'Nouvelle demande de contact — Fée Maison — '
        . $data['typeDemande'];

    $emailBody = implode("\n", [
        'Nouvelle demande de contact reçue sur le site Fée Maison',
        '',
        'Nom : ' . $data['nom'],
        'Prénom : ' . ($data['prenom'] ?: 'non renseigné'),
        'Téléphone : ' . $data['telephone'],
        'E-mail : ' . $data['email'],
        'Type de demande : ' . $data['typeDemande'],
        'Sous-type : ' . ($data['sousType'] ?: 'non applicable'),
        'Date souhaitée : ' . $date->format('d/m/Y'),
        'Nombre de personnes : ' . $data['nombrePersonnes'],
        'Lieu : ' . $data['lieu'],
        '',
        'Message :',
        $data['message'] ?: '(aucun message)',
        '',
        '---',
        'Consentement à la politique de confidentialité : Oui',
        'Envoyé depuis le formulaire de contact du site Fée Maison'
    ]);

    // ========================================================
    // 10. ENVOI VIA RESEND
    // ========================================================

    $payload = json_encode([
        'from' => $config['sender'],
        'to' => [$config['recipient']],
        'reply_to' => $data['email'],
        'subject' => $emailSubject,
        'text' => $emailBody
    ], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);

    $ch = curl_init('https://api.resend.com/emails');

    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 20,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
        CURLOPT_HTTPHEADER => [
            'Authorization: Bearer ' . $config['api_key'],
            'Content-Type: application/json'
        ],
        CURLOPT_POSTFIELDS => $payload
    ]);

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_errno($ch);

    curl_close($ch);

    // ========================================================
    // 11. VERIFICATION DU RESULTAT
    // ========================================================

    if (
        $response === false ||
        $httpCode < 200 ||
        $httpCode >= 300
    ) {
        error_log(
            'Fee Maison - Resend : HTTP '
            . $httpCode
            . ', cURL '
            . $curlError
        );

        respond(502, [
            'error' => "Votre message n'a pas pu être envoyé. Veuillez réessayer ou nous contacter par téléphone."
        ]);
    }

    $result = json_decode($response, true);

    if (empty($result['id'])) {
        throw new RuntimeException('Réponse Resend inattendue.');
    }

    // ========================================================
    // 12. CONFIRMATION AU FORMULAIRE
    // ========================================================

    respond(200, [
        'success' => true,
        'message' => 'Message envoyé avec succès.'
    ]);

} catch (Throwable $error) {

    error_log('Fee Maison - Erreur interne du formulaire.');

    respond(500, [
        'error' => 'Une erreur est survenue. Veuillez réessayer ou nous contacter par téléphone.'
    ]);
}
