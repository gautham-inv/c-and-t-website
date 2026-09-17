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

## Which Cloudflare account holds this site

Account: **`Candtengineers@gmail.com's Account`** (`5f391369ae934da50ae8835e87e65ddf`).
Project `c-and-t`, serving `candtengineers.com`, `www.candtengineers.com` and
`c-and-t-a7o.pages.dev`. Log in with `wrangler login` as that account before
running anything below; an Innovin account will not see this project.

### Finding: an orphaned third-party deployment at c-and-t.pages.dev

`c-and-t.pages.dev` is **not this project**. A Pages project named `c-and-t`
would normally own that hostname; this one was assigned `c-and-t-a7o.pages.dev`,
and the `-a7o` suffix is only appended when the plain name is already taken in
another account. Confirmed by comparing the two:

| | title | canonical |
|---|---|---|
| `c-and-t-a7o.pages.dev` (ours) | `… \| MEP, BIM & CFD \| Smart Engineering` | `https://www.candtengineers.com` |
| `c-and-t.pages.dev` (**not ours**) | `… — Smart Engineering \| MEP · BIM · CFD` | **none** |

So an older build of the C&T site is live on infrastructure outside the client's
control, with a working `POST /api/enquiry` (it returns 400 "missing fields"
rather than 500 "not set up", so it has a populated `RESEND_API_KEY`). It will
never receive any fix in this repo, whoever owns it receives or can redirect
enquiries submitted there, and with no canonical tag it also competes with
production in search results.

Action: find out who owns it — most likely a previous developer or an earlier
Innovin account — and delete it. Until then it is the weakest point in the whole
setup. `hostAllowed()` cannot help here: that code is not deployed there.

### Finding: RESEND_API_KEY is stored in plaintext, not as a secret

`wrangler pages secret list --project-name=c-and-t` returns an empty list, while
`wrangler pages download config c-and-t` returns the live key under
`[env.production.vars]`. Plaintext Pages variables are readable in the dashboard
by anyone with account access and retrievable by anyone holding a read-capable
API token — they are not encrypted at rest the way secrets are.

Fix, in this order (the key has been sitting in plaintext, so migrating the same
value forward preserves the exposure — rotate it):

1. Resend dashboard → revoke the current key, create a new one with **sending
   permission only**, scoped to the verified domain.
2. Store the new one as a secret, which reads from stdin and echoes nothing:
   ```bash
   wrangler pages secret put RESEND_API_KEY --project-name=c-and-t
   ```
3. Pages → Settings → Environment variables → **delete** the plaintext
   `RESEND_API_KEY` row, or the variable will keep shadowing the secret.

`CONTACT_TO_EMAIL`, `HR_TO_EMAIL` and `CONTACT_FROM_EMAIL` are not secrets and
are fine as plaintext variables.

Note `CONTACT_FROM_EMAIL` is currently `noreply@innovin.win` — mail for C&T is
being sent from an unrelated domain, which hurts deliverability and looks like
spoofing to receiving filters. Move it to a verified `candtengineers.com` sender.

## Outstanding: 1. Turnstile secret

The widget already exists — sitekey `0x4AAAAAAE6FiYsaj6ZHbag2`, wired into
`components/forms/FormSecurity.tsx`. Only the **secret key** is missing, and it
must never be pasted into a chat, a file or a shell argument. `wrangler` prompts
for it on stdin:

```bash
# Run this yourself; it prompts for the value and echoes nothing.
wrangler pages secret put TURNSTILE_SECRET_KEY --project-name=c-and-t
```

Install wrangler globally (`npm i -g wrangler`) for this rather than using the
project-local copy: a credential typed into a project-local executable is a
credential handed to every transitive build dependency.

Also confirm in the Turnstile dashboard that the widget's hostname list is
exactly `www.candtengineers.com` and `candtengineers.com`. It must **not**
include `c-and-t.pages.dev` — preview hosts are refused outright by
`hostAllowed()`, and the Function additionally rejects any token whose
`hostname` is not in `DEFAULT_TURNSTILE_HOSTNAMES` (`server/security.js`),
overridable per-environment with `TURNSTILE_HOSTNAMES`.

Verifying a token is not just `success === true`. The sitekey is public, so an
attacker can embed the same widget on a page they control and replay the tokens
real visitors solve there. `verifyTurnstile()` therefore also checks:

- `hostname` — token was solved on one of our domains, not the attacker's page
- `action` — `enquiry` tokens cannot be replayed against `/api/apply`

Both are covered by `scripts/security-test.mjs`, which exercises the live
siteverify endpoint using Cloudflare's documented test secrets.

## Outstanding: 2. Rate-limit KV namespace

Without this the per-IP limit is skipped and logged as a warning.

1. **Done.** `ct-rate-limit` exists in the C&T account:
   id `1bb4792788a241afa51b13409f0ef579`.

   > Cleanup owed in the *other* account: an identical `ct-rate-limit`
   > (`47ccf4d3438845e481655c194253ca36`) was created in *Innovin Prod* before
   > the account mismatch was spotted. It is empty and unused. Log back into
   > that account and run
   > `wrangler kv namespace delete --namespace-id=47ccf4d3438845e481655c194253ca36`.
2. Bind it. There is no `wrangler pages binding` command, so this step is
   dashboard-only: Pages project `c-and-t` → **Settings → Functions → KV
   namespace bindings**, for **Production** *and* **Preview**:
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
