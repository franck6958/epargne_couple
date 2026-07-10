import "server-only";

/**
 * Envoi d'email via l'API REST Resend (pas de SDK requis).
 * Si RESEND_API_KEY est vide, l'envoi est silencieusement ignoré (mode push-only).
 */
export async function sendEmail(opts: {
  to: string;
  subject: string;
  text: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return;

  const from = process.env.RESEND_FROM || "Épargne Couple <onboarding@resend.dev>";

  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: opts.to, subject: opts.subject, text: opts.text }),
    });
  } catch (e) {
    console.error("[email] échec envoi:", e);
  }
}
