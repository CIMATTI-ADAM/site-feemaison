
<?php

header('Content-Type: text/plain; charset=UTF-8');

echo "=== TEST FEE MAISON ===\n\n";

echo "Version PHP : " . PHP_VERSION . "\n\n";

// Vérification du module cURL
if (!function_exists('curl_init')) {
    echo "ERREUR : le module cURL est indisponible.";
    exit;
}

echo "Module cURL : OK\n\n";

// Test de connexion à Resend
$ch = curl_init('https://api.resend.com/emails');

curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CONNECTTIMEOUT => 10,
    CURLOPT_TIMEOUT => 15,
    CURLOPT_SSL_VERIFYPEER => true,
    CURLOPT_SSL_VERIFYHOST => 2
]);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$error = curl_error($ch);

curl_close($ch);

if ($response === false) {
    echo "Connexion à Resend : ECHEC\n";
    echo "Erreur : " . $error;
} else {
    echo "Connexion à Resend : OK\n";
    echo "Code HTTP : " . $httpCode . "\n";
    echo "Réponse : " . $response . "\n";
}

?>
