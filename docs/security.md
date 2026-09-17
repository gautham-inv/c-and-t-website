# Security

Scope of the attack surface: this is a static export on Cloudflare Pages, so
there is no application server. Everything an attacker can reach is one of:

1. static files under `out/` (built from `public/` + Next.js output)
2. the two Pages Functions in `functions/api/` — the only server-side code
3. the hosted Sanity Studio (`ct-consulting-engineers.sanity.studio`), which is
   outside this repo and protected by Sanity's own authentication

The controls in this repo are done. **Four steps are still outstanding and must
be done in the Cloudflare dashboard** — until they are, the forms fall back to
weaker protection (the code degrades gracefully, it does not break).

---

## Outstanding: 1. Turnstile

Without this the CAPTCHA check is skipped and logged as a warning.

1. Cloudflare dashboard → **Turnstile** → **Add widget**
   - Name: `candtengineers-forms`
   - Hostnames: `www.candtengineers.com`, `candtengineers.com` only. Do not add
     `c-and-t.pages.dev` — preview hosts are refused outright by `hostAllowed()`
     (step 4), so a widget there would be pointless.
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

## Outstanding: 4. Lock down preview deployments

Every Pages build stays reachable forever at `c-and-t.pages.dev` and at a
per-commit `<sha>.c-and-t.pages.dev`, serving the same Functions with the same
production secrets. Confirmed live: `POST https://c-and-t.pages.dev/api/enquiry`
reaches the real endpoint. That makes a preview host a **complete bypass of any
WAF or rate-limiting rule scoped to candtengineers.com**, and it exposes
unreleased content to anyone who guesses the name.

`hostAllowed()` in `server/security.js` now refuses form submissions on any
`.pages.dev` host, which closes the API bypass. The preview *site* is still
publicly readable, so also:

1. Cloudflare dashboard → **Zero Trust → Access → Applications → Add**
   - Type: **Self-hosted**
   - Subdomain/domain: `*.c-and-t.pages.dev`
   - Policy: **Allow** → *Emails ending in* `@innovinlabs.com`
2. Pages project → **Settings → Builds & deployments → Preview deployments**:
   restrict to specific branches rather than "All non-Production branches".

To exercise the form on a preview deployment, set `ALLOW_PREVIEW_FORMS=1` in
that environment's variables.

## Recommended, not yet done

- **Verify a sending domain in Resend.** Until then `CONTACT_FROM_EMAIL` falls
  back to Resend's shared sandbox sender, which only delivers to the address on
  the Resend account. Verifying the domain also lets you set SPF/DKIM/DMARC, so
  the notification mails stop looking like spoofed mail to your own filters.
- **HSTS `includeSubDomains`.** `public/_headers` sets `max-age` only. Adding
  `includeSubDomains` forces HTTPS on *every* `*.candtengineers.com` host, and
  cannot be undone for visitors who already cached it — confirm every subdomain
  (mail, staging, vendor) is HTTPS-only first. Only then consider `preload`.
- **Attachment antivirus.** Magic-byte validation proves a file *is* the type it
  claims; it does not prove the file is safe. A real `.docx` can carry macros,
  and `.docx`/`.zip` share the same `PK` signature, so a ZIP of anything passes
  as either. The control that actually catches this is AV scanning at the mail
  gateway (Microsoft 365 Defender / Google Workspace both do it) — confirm it is
  on for the inbox behind `CONTACT_TO_EMAIL` and `HR_TO_EMAIL`.
- **Restrict the Resend API key.** Resend supports sending-only keys. The
  production key should have no more than `emails:send`, scoped to the verified
  domain, so a leaked key cannot read logs or manage the account.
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

- **`Access-Control-Allow-Origin: *` on static assets.** A Cloudflare Pages
  default, and it will be flagged by any scanner. It is acceptable here: the
  assets are public marketing content, there is no authentication and no cookie
  or session for a cross-origin read to steal. It does **not** apply to
  `/api/*` — verified: the Functions return no ACAO, so cross-origin JavaScript
  cannot read a submission response. To silence the finding anyway, add
  `Access-Control-Allow-Origin: https://www.candtengineers.com` under `/*` in
  `public/_headers`.
- **Sanity dataset `production` is world-readable.** By design — a static build
  fetches content at build time with no token. Verified unauthenticated: 271
  published documents readable, **0 drafts readable**, writes denied
  (`insufficientPermissionsError`). The practical consequence is that anything
  *published* in Sanity is public the moment it is published, even before a page
  links to it. Do not use "published but unlinked" as an embargo.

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
