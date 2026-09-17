/**
 * Cloudflare Pages Function backing the job-application modal
 * (components/forms/ApplyModal.tsx). The site is a static export with no
 * Next.js server, so form delivery has to happen here instead of an API route.
 *
 * Sends the application as an email via Resend (https://resend.com), same
 * approach as functions/api/enquiry.js but routed to HR instead of sales.
 *
 * This endpoint is unauthenticated and reachable by anyone on the internet.
 * Every abuse control lives in ../../server/security.js — read that file's
 * header before changing anything here. The resume upload makes this the
 * higher-risk of the two forms: it is a direct path for an attacker-supplied
 * file to land in an HR inbox, so the extension allowlist is documents only
 * and the bytes are checked against the claimed type.
 *
 * Environment (Pages project → Settings → Environment variables):
 *   RESEND_API_KEY        — secret, shared with enquiry.js
 *   HR_TO_EMAIL           — inbox that should receive applications
 *   CONTACT_FROM_EMAIL    — optional, shared sender identity with enquiry.js
 *   TURNSTILE_SECRET_KEY  — secret; when unset the CAPTCHA check is skipped
 *   TURNSTILE_HOSTNAMES   — optional, comma-separated; overrides the hostnames a
 *                           Turnstile token is accepted from
 *   ALLOWED_ORIGINS       — optional, extra origins for preview deployments
 * Bindings:
 *   RATE_LIMIT            — KV namespace for per-IP limiting (optional)
 */

import {
  LIMITS,
  RESUME_EXTENSIONS,
  escapeHtml,
  field,
  honeypotTripped,
  hostAllowed,
  json,
  originAllowed,
  rateLimit,
  reject,
  safeUrl,
  subjectSafe,
  validEmail,
  validateUpload,
  verifyTurnstile,
} from "../../server/security.js";

export async function onRequestPost(context) {
  const { request, env } = context;

  if (!env.RESEND_API_KEY || !env.HR_TO_EMAIL) {
    console.error("[apply] missing RESEND_API_KEY or HR_TO_EMAIL");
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
    console.warn("[security] rejected: honeypot (apply)");
    return json({ ok: true });
  }

  if ((await verifyTurnstile(form, request, env, "apply")) === false) {
    return reject("turnstile", 403, "Verification failed. Please reload and try again.");
  }

  const limited = await rateLimit(request, env, { key: "apply", limit: 3, windowSeconds: 600 });
  if (!limited.ok) {
    return json({ error: "Too many submissions. Please try again shortly." }, 429);
  }

  const role = field(form, "role", LIMITS.role);
  const name = field(form, "name", LIMITS.name);
  const email = field(form, "email", LIMITS.email);
  const phone = field(form, "phone", LIMITS.phone);
  const linkedin = safeUrl(field(form, "linkedin", LIMITS.linkedin));
  const message = field(form, "message", LIMITS.message);
  const resume = form.get("resume");

  if (!name || !email || !phone || !(resume instanceof File) || resume.size === 0) {
    return reject("missing-fields", 400, "Missing required fields.");
  }
  if (!validEmail(email)) {
    return reject("invalid-email", 400, "Invalid email address.");
  }

  const checked = await validateUpload(resume, RESUME_EXTENSIONS);
  if (!checked.ok) return reject(checked.tag, 400, checked.message);
  const attachments = [checked.attachment];

  const html = `
    <h2>New job application${role ? ` — ${escapeHtml(role)}` : ""}</h2>
    <p><strong>Name:</strong> ${escapeHtml(name)}</p>
    <p><strong>Email:</strong> ${escapeHtml(email)}</p>
    <p><strong>Phone:</strong> ${escapeHtml(phone)}</p>
    ${linkedin ? `<p><strong>LinkedIn / portfolio:</strong> ${escapeHtml(linkedin)}</p>` : ""}
    ${message ? `<p><strong>Cover note:</strong><br>${escapeHtml(message).replace(/\n/g, "<br>")}</p>` : ""}
  `.trim();

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.CONTACT_FROM_EMAIL || "C&T Website <onboarding@resend.dev>",
      to: [env.HR_TO_EMAIL],
      reply_to: email,
      subject: role
        ? `New application: ${subjectSafe(role)} — ${subjectSafe(name)}`
        : `New application from ${subjectSafe(name)}`,
      html,
      attachments,
    }),
  });

  if (!res.ok) {
    console.error("[apply] Resend error", res.status, await res.text());
    return json({ error: "Couldn't send the email." }, 502);
  }

  return json({ ok: true });
}
