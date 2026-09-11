import "jsr:@supabase/functions-js/edge-runtime.d.ts";

import { createClient } from "npm:@supabase/supabase-js@2.57.4";

// ============================================================
// CORS
// ============================================================

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey",
};

// ============================================================
// CONFIGURATION
// ============================================================

// Adresse qui recevra les demandes du formulaire.
// La variable sera configurée dans les secrets Supabase.
// La valeur par défaut permet de conserver ton adresse actuelle.
const RECIPIENT_EMAIL =
  Deno.env.get("CONTACT_FORM_RECIPIENT") ??
  "feemaison.lannion@gmail.com";

// Clé API Resend.
// Elle sera ajoutée plus tard dans les secrets Supabase.
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

// ============================================================
// EDGE FUNCTION
// ============================================================

Deno.serve(async (req: Request) => {
  // Réponse aux requêtes CORS du navigateur
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  // Seules les requêtes POST sont autorisées
  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({
        error: "Méthode non autorisée.",
      }),
      {
        status: 405,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      },
    );
  }

  try {
    // ========================================================
    // 1. RÉCUPÉRATION DU FORMULAIRE
    // ========================================================

    const body = await req.json();

    // ========================================================
    // 2. ANTI-SPAM : HONEYPOT
    // ========================================================

    // Le champ "website" est invisible pour un utilisateur normal.
    // S'il est rempli, il s'agit probablement d'un robot.
    if (body.website) {
      return new Response(
        JSON.stringify({
          success: true,
        }),
        {
          status: 200,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    // ========================================================
    // 3. VALIDATION DES CHAMPS OBLIGATOIRES
    // ========================================================

    const required = [
      "nom",
      "telephone",
      "email",
      "typeDemande",
      "dateSouhaitee",
      "nombrePersonnes",
      "lieu",
    ];

    for (const field of required) {
      if (!body[field] || String(body[field]).trim() === "") {
        return new Response(
          JSON.stringify({
            error: `Le champ ${field} est obligatoire.`,
          }),
          {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          },
        );
      }
    }

    // ========================================================
    // 4. VALIDATION DE L'ADRESSE E-MAIL
    // ========================================================

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(body.email)) {
      return new Response(
        JSON.stringify({
          error: "Format d'e-mail invalide.",
        }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    // ========================================================
    // 5. CONNEXION À SUPABASE
    // ========================================================

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    // ========================================================
    // 6. ENREGISTREMENT DE LA DEMANDE
    // ========================================================

    const { error: dbError } = await supabase
      .from("contact_submissions")
      .insert({
        nom: body.nom,
        prenom: body.prenom || null,
        telephone: body.telephone,
        email: body.email,
        type_demande: body.typeDemande,
        sous_type: body.sousType || null,
        date_souhaitee: body.dateSouhaitee,
        nombre_personnes: parseInt(body.nombrePersonnes, 10),
        lieu: body.lieu,
        message: body.message || null,
        recipient_email: RECIPIENT_EMAIL,
      });

    if (dbError) {
      console.error("Database error:", dbError);

      return new Response(
        JSON.stringify({
          error:
            "Une erreur est survenue lors de l'enregistrement de votre demande.",
        }),
        {
          status: 500,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    // ========================================================
    // 7. CONSTRUCTION DE L'E-MAIL
    // ========================================================

    const emailSubject =
      `Nouvelle demande de contact — Fée Maison — ${body.typeDemande}`;

    const emailBody = [
      "Nouvelle demande de contact reçue sur le site Fée Maison",
      "",
      `Nom : ${body.nom}`,
      `Prénom : ${body.prenom || "non renseigné"}`,
      `Téléphone : ${body.telephone}`,
      `E-mail : ${body.email}`,
      `Type de demande : ${body.typeDemande}`,
      body.sousType ? `Sous-type : ${body.sousType}` : "",
      `Date souhaitée : ${body.dateSouhaitee}`,
      `Nombre de personnes : ${body.nombrePersonnes}`,
      `Lieu : ${body.lieu}`,
      "",
      "Message :",
      body.message || "(aucun message)",
      "",
      "---",
      "Envoyé depuis le formulaire de contact du site Fée Maison",
    ]
      .filter(Boolean)
      .join("\n");

    // ========================================================
    // 8. VÉRIFICATION DE LA CONFIGURATION RESEND
    // ========================================================

    if (!RESEND_API_KEY) {
      console.error("RESEND_API_KEY n'est pas configurée.");

      // On garde une trace dans email_queue
      await supabase.from("email_queue").insert({
        to_email: RECIPIENT_EMAIL,
        subject: emailSubject,
        body: emailBody,
        status: "pending",
      });

      return new Response(
        JSON.stringify({
          error:
            "Votre demande a été enregistrée, mais le service d'envoi d'e-mail n'est pas encore configuré.",
        }),
        {
          status: 500,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    // ========================================================
    // 9. ENVOI RÉEL DE L'E-MAIL AVEC RESEND
    // ========================================================

    const resendResponse = await fetch(
      "https://api.resend.com/emails",
      {
        method: "POST",

        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          // Adresse temporaire fournie par Resend.
          // Nous pourrons ensuite la remplacer par une adresse
          // liée à ton propre domaine après vérification du domaine.
          from: "Fée Maison <onboarding@resend.dev>",

          to: [RECIPIENT_EMAIL],

          // Quand tu recevras le message et cliqueras sur
          // "Répondre", la réponse sera adressée directement
          // au client qui a rempli le formulaire.
          reply_to: body.email,

          subject: emailSubject,

          text: emailBody,
        }),
      },
    );

    // ========================================================
    // 10. TRAITEMENT DE LA RÉPONSE RESEND
    // ========================================================

    if (!resendResponse.ok) {
      const resendError = await resendResponse.text();

      console.error(
        "Erreur lors de l'envoi Resend :",
        resendError,
      );

      // La demande est bien enregistrée dans contact_submissions,
      // mais l'e-mail n'a pas pu partir.
      await supabase.from("email_queue").insert({
        to_email: RECIPIENT_EMAIL,
        subject: emailSubject,
        body: emailBody,
        status: "pending",
      });

      return new Response(
        JSON.stringify({
          error:
            "Votre demande a été enregistrée, mais l'e-mail n'a pas pu être envoyé. Vous pouvez également nous contacter par téléphone.",
        }),
        {
          status: 500,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    // ========================================================
    // 11. L'E-MAIL A BIEN ÉTÉ ACCEPTÉ PAR RESEND
    // ========================================================

    const resendResult = await resendResponse.json();

    console.log(
      "E-mail envoyé avec succès :",
      resendResult,
    );

    // On conserve également une trace dans email_queue.
    // Cette fois, le statut est "sent".
    const { error: emailLogError } = await supabase
      .from("email_queue")
      .insert({
        to_email: RECIPIENT_EMAIL,
        subject: emailSubject,
        body: emailBody,
        status: "sent",
      });

    if (emailLogError) {
      // Ce problème n'empêche pas de considérer l'envoi
      // comme réussi : Resend a déjà accepté le message.
      console.error(
        "Erreur lors de l'enregistrement du journal email :",
        emailLogError,
      );
    }

    // ========================================================
    // 12. RÉPONSE AU SITE
    // ========================================================

    return new Response(
      JSON.stringify({
        success: true,
        message: "Message envoyé avec succès.",
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      },
    );
  } catch (err) {
    // ========================================================
    // ERREUR INATTENDUE
    // ========================================================

    console.error("Edge function error:", err);

    return new Response(
      JSON.stringify({
        error:
          "Une erreur inattendue est survenue. Veuillez réessayer ou nous contacter par téléphone.",
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      },
    );
  }
});