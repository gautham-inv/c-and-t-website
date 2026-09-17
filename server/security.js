/**
 * Shared hardening helpers for the public Cloudflare Pages Functions
 * (functions/api/enquiry.js, functions/api/apply.js).
 *
 * Deliberately lives OUTSIDE functions/ — every file under functions/ is
 * turned into a public route by Pages, and this module must never be
 * reachable over HTTP. Pages bundles the import at deploy time.
 *
 * The threat model is an unauthenticated internet attacker POSTing to a form
 * endpoint that spends the company's Resend quota and drops attachments into
 * a staff inbox. Controls, cheapest first:
 *   1. same-origin check   — kills naive cross-site scripted abuse
 *   2. honeypot            — kills dumb form-filler bots at zero UX cost
 *   3. Turnstile           — kills headless browsers / commodity spam tooling
 *   4. KV rate limit       — bounds the damage of anything that gets through
 *   5. input + file limits — bounds what a single accepted request can carry
 */

/** Response headers for every API reply: never cached, never sniffed, never framed. */
export const SECURITY_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  // No Access-Control-Allow-Origin: keeps cross-origin JS from reading replies.
};

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: SECURITY_HEADERS });
}

/**
 * Generic client-facing error. Detail stays in the logs: telling an attacker
 * *which* control tripped is free reconnaissance for tuning their next try.
 */
export function reject(tag, status = 400, message = "We couldn't process that submission.") {
  console.warn(`[security] rejected: ${tag}`);
  return json({ error: message }, status);
}

/* ------------------------------------------------------------------ origin */

/**
 * Same-origin enforcement. Browsers always attach Origin to cross-origin POSTs,
 * so a mismatch is a cross-site submission. curl can omit Origin entirely, so
 * this is a cheap filter rather than a boundary — Turnstile and the rate limit
 * are what actually hold. ALLOWED_ORIGINS (comma-separated) can widen it for
 * Pages preview deployments.
 */
export function originAllowed(request, env) {
  const origin = request.headers.get("Origin");
  if (!origin) return true; // non-browser client; later controls handle it

  const allowed = new Set(
    (env.ALLOWED_ORIGINS || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );
  allowed.add(new URL(request.url).origin);

  return allowed.has(origin);
}

/**
 * Refuses form submissions addressed to a Cloudflare Pages preview host.
 *
 * Every Pages deployment stays reachable forever at c-and-t.pages.dev and at a
 * per-commit <sha>.c-and-t.pages.dev, each running this same Function with the
 * same production secrets. That makes a preview host a complete bypass of any
 * WAF or rate-limiting rule scoped to candtengineers.com: an attacker who is
 * blocked on the apex domain simply re-sends the request to the .pages.dev
 * name and gets the same email sent on the same Resend quota.
 *
 * Blocking at the Function is the backstop, not the fix — the preview site is
 * still readable. Put Cloudflare Access in front of preview deployments to
 * close it properly (docs/security.md). Set ALLOW_PREVIEW_FORMS=1 on a preview
 * environment when you genuinely need to exercise the form there.
 */
export function hostAllowed(request, env) {
  if (env.ALLOW_PREVIEW_FORMS === "1") return true;
  return !new URL(request.url).hostname.endsWith(".pages.dev");
}

/* ---------------------------------------------------------------- honeypot */

/**
 * Hidden field a human never sees and never fills. Anything non-empty is a bot
 * that parsed the DOM and filled every input it found.
 */
export const HONEYPOT_FIELD = "website";

export function honeypotTripped(form) {
  return String(form.get(HONEYPOT_FIELD) ?? "").trim() !== "";
}

/* --------------------------------------------------------------- turnstile */

/**
 * Hostnames a Turnstile token is allowed to have been solved on. Overridable
 * with TURNSTILE_HOSTNAMES (comma-separated) for a preview environment.
 */
const DEFAULT_TURNSTILE_HOSTNAMES = ["www.candtengineers.com", "candtengineers.com"];

/** Cloudflare documents Turnstile tokens as at most 2048 characters. */
const MAX_TURNSTILE_TOKEN = 2048;

/**
 * Verifies a Cloudflare Turnstile token server-side.
 *
 * `success: true` on its own is NOT sufficient, which is the part that is easy
 * to get wrong. A token is only proof that *someone* solved *a* challenge for
 * this sitekey — the sitekey is public, so an attacker can embed the same
 * widget on a page they control, have real visitors (or a solving service)
 * generate tokens, and replay them here. Two extra checks close that:
 *
 *   hostname — the token must have been solved on one of our own domains,
 *              not on the attacker's page
 *   action   — the token must come from the form it was minted for, so a
 *              token from the enquiry widget cannot be replayed against the
 *              job-application endpoint
 *
 * Returns "skip" when TURNSTILE_SECRET_KEY is unset, so the forms keep working
 * between deploying this code and storing the secret. Set the secret to make
 * the check mandatory — until then the endpoint is only as strong as the rate
 * limit, so treat the unset state as temporary.
 */
export async function verifyTurnstile(form, request, env, expectedAction) {
  if (!env.TURNSTILE_SECRET_KEY) {
    console.warn("[security] TURNSTILE_SECRET_KEY unset — CAPTCHA check skipped");
    return "skip";
  }

  const token = String(form.get("cf-turnstile-response") ?? "");
  if (!token || token.length > MAX_TURNSTILE_TOKEN) return false;

  const expectedHostnames = new Set(
    (env.TURNSTILE_HOSTNAMES || "")
      .split(",")
      .map((h) => h.trim())
      .filter(Boolean),
  );
  if (expectedHostnames.size === 0) {
    DEFAULT_TURNSTILE_HOSTNAMES.forEach((h) => expectedHostnames.add(h));
  }

  const body = new URLSearchParams({
    secret: env.TURNSTILE_SECRET_KEY,
    response: token,
  });
  const ip = clientIp(request);
  if (ip) body.set("remoteip", ip);

  let out;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      // Without a timeout a hung siteverify would hold the Worker open until
      // the platform kills it, turning an outage into a cheap DoS lever.
      signal: AbortSignal.timeout(10_000),
      body,
    });
    if (!res.ok) throw new Error(`siteverify ${res.status}`);
    out = await res.json();
  } catch (err) {
    // Fail closed: a verification outage must not silently open the endpoint.
    console.error("[security] turnstile verify failed", err);
    return false;
  }

  if (out.success !== true) {
    console.warn("[security] turnstile rejected:", JSON.stringify(out["error-codes"] ?? []));
    return false;
  }
  if (!expectedHostnames.has(out.hostname)) {
    console.warn(`[security] turnstile hostname mismatch: ${out.hostname}`);
    return false;
  }
  if (expectedAction && out.action !== expectedAction) {
    console.warn(`[security] turnstile action mismatch: ${out.action} != ${expectedAction}`);
    return false;
  }

  return true;
}

/* -------------------------------------------------------------- rate limit */

export function clientIp(request) {
  return request.headers.get("CF-Connecting-IP") || "";
}

/**
 * Fixed-window per-IP rate limit backed by a KV namespace bound as RATE_LIMIT.
 *
 * KV is eventually consistent, so under a burst the true count can undershoot —
 * fine here, where the goal is bounding sustained abuse (quota burn, inbox
 * flooding), not exact accounting. No binding → the limit is skipped and the
 * Cloudflare dashboard Rate Limiting Rule is the only backstop.
 */
export async function rateLimit(request, env, { key, limit = 5, windowSeconds = 600 }) {
  if (!env.RATE_LIMIT) {
    console.warn("[security] RATE_LIMIT KV unbound — per-IP limiting skipped");
    return { ok: true };
  }

  const ip = clientIp(request) || "unknown";
  const window = Math.floor(Date.now() / 1000 / windowSeconds);
  const bucket = `rl:${key}:${ip}:${window}`;

  try {
    const count = Number((await env.RATE_LIMIT.get(bucket)) ?? 0);
    if (count >= limit) return { ok: false, retryAfter: windowSeconds };

    // expirationTtl lets KV reclaim the key; no cleanup job needed.
    await env.RATE_LIMIT.put(bucket, String(count + 1), {
      expirationTtl: Math.max(windowSeconds, 60),
    });
    return { ok: true };
  } catch (err) {
    // Availability over strictness: a KV blip shouldn't break the contact form.
    console.error("[security] rate limit backend error", err);
    return { ok: true };
  }
}

/* ------------------------------------------------------------------ fields */

/**
 * Normalises one text field: strips control characters (CR/LF included, which
 * is what keeps attacker text out of the mail subject line), removes the
 * zero-width characters spam tooling uses to dodge keyword filters, and
 * truncates. Length caps matter because every field is echoed into an email
 * body an employee opens.
 */
export function field(form, key, maxLength) {
  const raw = String(form.get(key) ?? "");
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim()
    .slice(0, maxLength);
}

export const LIMITS = {
  name: 120,
  company: 160,
  email: 254, // RFC 5321 maximum
  phone: 40,
  role: 160,
  division: 80,
  services: 400,
  linkedin: 400,
  message: 5000,
};

/**
 * Pragmatic email check. Rejects whitespace, so CR/LF can never reach the
 * Reply-To header, and bounds length so the header can't be padded out.
 */
export function validEmail(email) {
  return (
    email.length <= LIMITS.email &&
    /^[^@\s<>"';,]+@[^@\s<>"';,]+\.[A-Za-z]{2,}$/.test(email)
  );
}

/** URL check for the optional LinkedIn/portfolio field — http(s) only, so no javascript: in the email. */
export function safeUrl(value) {
  if (!value) return "";
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : "";
  } catch {
    return "";
  }
}

/** Escapes text interpolated into the notification email's HTML body. */
export function escapeHtml(s) {
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(s).replace(/[&<>"']/g, (c) => map[c]);
}

/** Subject lines are single-line and bounded — see field() on why CR/LF matters. */
export function subjectSafe(s, max = 120) {
  return String(s).replace(/[\r\n]+/g, " ").trim().slice(0, max) || "(not given)";
}

/* ----------------------------------------------------------------- uploads */

/**
 * 10 MB. Two independent reasons, both lower than the previous 25–35 MB:
 *   - Resend caps total message size at 40 MB, and base64 inflates by ~33%,
 *     so a 35 MB upload produced a ~47 MB payload that could never send.
 *   - A Worker holds the ArrayBuffer AND the base64 string at once, against a
 *     128 MB isolate limit, so large uploads were a cheap OOM lever.
 */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/**
 * Magic-byte signatures. The client-side `accept` attribute and the file
 * extension are both attacker-controlled, so content type is decided here from
 * the bytes: a .exe renamed to .pdf fails this even though its name passes.
 */
const SIGNATURES = [
  { ext: ["pdf"], bytes: [0x25, 0x50, 0x44, 0x46] }, // %PDF
  { ext: ["doc", "xls", "ppt"], bytes: [0xd0, 0xcf, 0x11, 0xe0] }, // OLE2
  { ext: ["docx", "xlsx", "pptx", "zip"], bytes: [0x50, 0x4b, 0x03, 0x04] }, // ZIP
  { ext: ["docx", "xlsx", "pptx", "zip"], bytes: [0x50, 0x4b, 0x05, 0x06] }, // empty ZIP
  { ext: ["png"], bytes: [0x89, 0x50, 0x4e, 0x47] },
  { ext: ["jpg", "jpeg"], bytes: [0xff, 0xd8, 0xff] },
  { ext: ["gif"], bytes: [0x47, 0x49, 0x46, 0x38] },
  { ext: ["webp"], bytes: [0x52, 0x49, 0x46, 0x46] }, // RIFF
];

/** Resumes: documents only. No archives — an applicant never needs to send one. */
export const RESUME_EXTENSIONS = ["pdf", "doc", "docx"];

/** Enquiries: documents, drawings and images. ZIP allowed for drawing sets. */
export const ENQUIRY_EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
  "zip",
];

/**
 * Strips the attacker's control over the attachment filename: directory
 * components (../ and \), control characters, and the double-extension trick
 * ("cv.pdf.exe" — which some mail clients render using the *first* extension).
 * Always returns "<safe stem>.<validated ext>".
 */
export function sanitizeFilename(name, ext) {
  const base = String(name)
    .split(/[\\/]/)
    .pop()
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/\.[^.]*$/, "") // drop the original extension
    .replace(/[^A-Za-z0-9 ._-]/g, "_") // collapse everything exotic
    .replace(/^[.\s]+/, "") // no leading dots → no hidden files
    .trim()
    .slice(0, 80);

  return `${base || "attachment"}.${ext}`;
}

/**
 * Validates one upload and returns a Resend attachment object.
 * Order matters: size is checked before the buffer is read into memory.
 *
 * @returns {{ ok: true, attachment: object } | { ok: false, tag: string, message: string }}
 */
export async function validateUpload(file, allowedExtensions) {
  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      tag: "upload-too-large",
      message: "That file is too large (10 MB maximum).",
    };
  }

  const ext = (String(file.name).split(".").pop() || "").toLowerCase();
  if (!allowedExtensions.includes(ext)) {
    return {
      ok: false,
      tag: `upload-ext:${ext || "none"}`,
      message: `That file type isn't accepted. Allowed: ${allowedExtensions.join(", ")}.`,
    };
  }

  const buffer = await file.arrayBuffer();
  const head = new Uint8Array(buffer.slice(0, 8));
  const matches = SIGNATURES.some(
    (sig) => sig.ext.includes(ext) && sig.bytes.every((b, i) => head[i] === b),
  );
  if (!matches) {
    // Name says one thing, bytes say another: treat as hostile, not as a typo.
    return {
      ok: false,
      tag: `upload-signature-mismatch:${ext}`,
      message: `That file doesn't look like a valid ${ext.toUpperCase()}.`,
    };
  }

  return {
    ok: true,
    attachment: {
      filename: sanitizeFilename(file.name, ext),
      content: arrayBufferToBase64(buffer),
    },
  };
}

function arrayBufferToBase64(buf) {
  let binary = "";
  const bytes = new Uint8Array(buf);
  const chunk = 0x8000; // stays well under the argument-count limit of apply()
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}
