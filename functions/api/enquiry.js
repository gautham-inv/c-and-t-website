/**
 * Cloudflare Pages Function backing the "Get in touch" enquiry modal
 * (components/forms/EnquiryModal.tsx). The site is a static export with no
 * Next.js server, so form delivery has to happen here instead of an API route.
 *
 * Sends the submission as an email via Resend (https://resend.com).
 *
 * This endpoint is unauthenticated and reachable by anyone on the internet.
 * Every abuse control lives in ../../server/security.js — read that file's
 * header before changing anything here.
 *
 * Environment (Pages project → Settings → Environment variables):
 *   RESEND_API_KEY        — secret, from the Resend dashboard
 *   CONTACT_TO_EMAIL      — inbox that should receive enquiries
 *   CONTACT_FROM_EMAIL    — optional, e.g. "C&T Website <enquiries@yourdomain.com>";
 *                           defaults to Resend's shared sandbox sender, which
 *                           only delivers to the address on the Resend account
 *                           until a sending domain is verified.
 *   TURNSTILE_SECRET_KEY  — secret; when unset the CAPTCHA check is skipped
 *   TURNSTILE_HOSTNAMES   — optional, comma-separated; overrides the hostnames a
 *                           Turnstile token is accepted from
 *   ALLOWED_ORIGINS       — optional, extra origins for preview deployments
 * Bindings:
 *   RATE_LIMIT            — KV namespace for per-IP limiting (optional)
 */

import {
  ENQUIRY_EXTENSIONS,
  LIMITS,
  escapeHtml,
  field,
  honeypotTripped,
  hostAllowed,
  json,
  originAllowed,
  rateLimit,
  reject,
  subjectSafe,
  validEmail,
  validateUpload,
  verifyTurnstile,
} from "../../server/security.js";

export async function onRequestPost(context) {
  const { request, env } = context;

  if (!env.RESEND_API_KEY || !env.CONTACT_TO_EMAIL) {
    console.error("[enquiry] missing RESEND_API_KEY or CONTACT_TO_EMAIL");
    return json({ error: "Form isn't set up yet." }, 500);
  }

  // Preview hosts run this same code with the same secrets, so they bypass any
  // WAF rule scoped to the apex domain. See hostAllowed().
  if (!hostAllowed(request, env)) return reject("preview-host", 403);
  if (!originAllowed(request, env)) return reject("origin", 403);

  let form;
  try {
    form = await request.formData();
  } catch {
    return reject("malformed-formdata", 400, "Invalid form submission.");
  }

  // Bot checks run before the rate limit so obvious bots don't consume a
  // legitimate visitor's budget from a shared/NAT'd IP.
  if (honeypotTripped(form)) {
    // Answer 200: a bot that sees a rejection retries with the field removed.
    console.warn("[security] rejected: honeypot (enquiry)");
    return json({ ok: true });
  }

  if ((await verifyTurnstile(form, request, env, "enquiry")) === false) {
    return reject("turnstile", 403, "Verification failed. Please reload and try again.");
  }

  const limited = await rateLimit(request, env, { key: "enquiry", limit: 5, windowSeconds: 600 });
  if (!limited.ok) {
    return json({ error: "Too many submissions. Please try again shortly." }, 429);
  }

  const company = field(form, "company", LIMITS.company);
  const email = field(form, "email", LIMITS.email);
  const phone = field(form, "phone", LIMITS.phone);
  const division = field(form, "division", LIMITS.division);
  const services = field(form, "services", LIMITS.services);
  const message = field(form, "message", LIMITS.message);
  const file = form.get("file");

  if (!company || !email || !phone || !division || !message) {
    return reject("missing-fields", 400, "Missing required fields.");
  }
  if (!validEmail(email)) {
    return reject("invalid-email", 400, "Invalid email address.");
  }

  const attachments = [];
  if (file instanceof File && file.size > 0) {
    const checked = await validateUpload(file, ENQUIRY_EXTENSIONS);
    if (!checked.ok) return reject(checked.tag, 400, checked.message);
    attachments.push(checked.attachment);
  }

  const html = `
    <h2>New project enquiry</h2>
    <p><strong>Company:</strong> ${escapeHtml(company)}</p>
    <p><strong>Email:</strong> ${escapeHtml(email)}</p>
    <p><strong>Phone:</strong> ${escapeHtml(phone)}</p>
    <p><strong>Practice:</strong> ${escapeHtml(division)}</p>
    <p><strong>Services:</strong> ${services ? escapeHtml(services) : "Not specified"}</p>
    <p><strong>Message:</strong><br>${escapeHtml(message).replace(/\n/g, "<br>")}</p>
  `.trim();

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.CONTACT_FROM_EMAIL || "C&T Website <onboarding@resend.dev>",
      to: [env.CONTACT_TO_EMAIL],
      reply_to: email,
      subject: `New enquiry from ${subjectSafe(company)}`,
      html,
      attachments: attachments.length ? attachments : undefined,
    }),
  });

  if (!res.ok) {
    console.error("[enquiry] Resend error", res.status, await res.text());
    return json({ error: "Couldn't send the email." }, 502);
  }

  return json({ ok: true });
}
