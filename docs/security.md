# Security

Scope of the attack surface: this is a static export on Cloudflare Pages, so
there is no application server. Everything an attacker can reach is one of:

1. static files under `out/` (built from `public/` + Next.js output)
2. the two Pages Functions in `functions/api/` — the only server-side code
3. the hosted Sanity Studio (`ct-consulting-engineers.sanity.studio`), which is
   outside this repo and protected by Sanity's own authentication

The controls in this repo are done. **Three steps are still outstanding and must
be done in the Cloudflare dashboard** — until they are, the forms fall back to
weaker protection (the code degrades gracefully, it does not break).

---

## Outstanding: 1. Turnstile

Without this the CAPTCHA check is skipped and logged as a warning.

1. Cloudflare dashboard → **Turnstile** → **Add widget**
   - Name: `candtengineers-forms`
   - Hostnames: `www.candtengineers.com`, `candtengineers.com`, `c-and-t.pages.dev`
   - Widget mode: **Managed**
2. Copy the **site key** and **secret key**.
3. Pages project `c-and-t` → **Settings → Environment variables → Production**:
   - `TURNSTILE_SECRET_KEY` = the secret key — set as **Secret**, not plaintext
4. GitHub repo → **Settings → Secrets and variables → Actions → Variables**:
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY` = the site key (public; it ships in the
     bundle by design), then add it to the `Build` step env in
     `.github/workflows/deploy.yml` alongside the other `NEXT_PUBLIC_*` vars.

Set both keys or neither. A site key with no secret shows visitors a widget that
is never actually verified.

## Outstanding: 2. Rate-limit KV namespace

Without this the per-IP limit is skipped and logged as a warning.

1. Cloudflare dashboard → **Workers & Pages → KV → Create namespace**, named
   `ct-rate-limit`.
2. Pages project `c-and-t` → **Settings → Functions → KV namespace bindings**,
   for **Production** *and* **Preview**:
   - Variable name: `RATE_LIMIT` (exact — `server/security.js` reads `env.RATE_LIMIT`)
   - Namespace: `ct-rate-limit`

Current budgets, in `functions/api/*.js`: enquiry 5 per 10 min per IP, apply
3 per 10 min per IP.

## Outstanding: 3. WAF rate-limiting rule

Defence in depth: this runs at Cloudflare's edge, so it stops abuse *before* a
Function invocation is billed. The in-code limit only runs after the request
has already reached the Worker.

Security → **WAF → Rate limiting rules → Create**:

- Name: `api-form-abuse`
- If incoming requests match: `URI Path` `starts with` `/api/`
- With the same characteristics: `IP address`
- When rate exceeds: **10 requests** per **1 minute**
- Then: **Block**, duration **1 hour**

## Recommended, not yet done

- **Verify a sending domain in Resend.** Until then `CONTACT_FROM_EMAIL` falls
  back to Resend's shared sandbox sender, which only delivers to the address on
  the Resend account. Verifying the domain also lets you set SPF/DKIM/DMARC, so
  the notification mails stop looking like spoofed mail to your own filters.
- **HSTS `includeSubDomains`.** `public/_headers` sets `max-age` only. Adding
  `includeSubDomains` forces HTTPS on *every* `*.candtengineers.com` host, and
  cannot be undone for visitors who already cached it — confirm every subdomain
  (mail, staging, vendor) is HTTPS-only first. Only then consider `preload`.
- **Scope the Sanity write token.** `SANITY_API_WRITE_TOKEN` in `.env.local` is
  a local-only build/seed credential and is correctly gitignored and absent from
  the client bundle. Confirm in sanity.io/manage that it is scoped to the
  `production` dataset and rotate it if it has ever been shared.

## Standing rules

- **Never put a secret in a `NEXT_PUBLIC_*` variable.** Next.js inlines those
  into the browser bundle. Server-side secrets belong in the Pages project's
  environment variables, read via `env.*` inside a Function.
- **Nothing sensitive goes in `public/`.** Every file there is published
  verbatim. `npm run deploy` uploads the *local* `out/` directory, so a stray
  file that CI would never have built still reaches production that way — which
  is why `.DS_Store` and `*.pdf` are gitignored.
- **Anything under `functions/` becomes a public route.** Shared helpers live in
  `server/` for exactly this reason; do not move `security.js` into `functions/`.
- **Treat all form input as hostile.** It is emailed to a colleague who will
  open it. Validate uploads by magic bytes, never by extension or by the
  client's `accept` attribute.

## Verifying the controls

```bash
# Unit-test the input/upload controls (path traversal, renamed .exe,
# CRLF header injection, javascript: URLs, honeypot):
node scripts/security-test.mjs

# Check the live security headers:
curl -sSI https://www.candtengineers.com/ | grep -iE 'content-security|strict-transport|x-frame|permissions-policy'

# Confirm rate limiting is active (safe: these hit the 400 validation path
# and send no email). Expect 400s turning into 429 once the KV limit is live:
for i in $(seq 1 20); do
  curl -sS -o /dev/null -w '%{http_code} ' -X POST -F 'company=' \
    https://www.candtengineers.com/api/enquiry
done; echo
```

## Known-accepted findings

- **`npm audit` reports ~15 advisories.** All are build-time toolchain
  dependencies of the Sanity Studio (`sharp`, `postcss`, `js-yaml`, `smol-toml`)
  and require a breaking `sanity` major bump to clear. None ship to the browser
  and none run at request time: the site is static HTML and the Functions have
  no npm dependencies. Re-assess when upgrading Sanity.
- **CSP uses `script-src 'unsafe-inline'`.** Unavoidable for a static export —
  there is no server to mint a per-request nonce, and Next.js inlines its
  hydration payload into every page. The rest of the policy (`object-src
  'none'`, `base-uri`, `form-action`, origin allowlists) is what carries the
  weight; see the comment in `public/_headers`.
