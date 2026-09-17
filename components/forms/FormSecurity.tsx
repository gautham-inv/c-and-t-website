"use client";

import { useEffect, useRef } from "react";

/**
 * Client-side halves of the anti-abuse controls on the two public forms
 * (EnquiryModal, ApplyModal). Neither of these *is* the control — both are
 * enforced server-side in server/security.js. These only supply the inputs the
 * Function checks, so bypassing them client-side achieves nothing.
 */

/**
 * The Turnstile sitekey is PUBLIC — it is rendered into the widget markup on
 * every page, so there is nothing to protect. The literal fallback mirrors the
 * pattern in sanity/env.ts and guarantees the widget renders even if the CI
 * variable is missing; the env var still wins, so a preview environment can
 * point at a different widget. The matching SECRET key is never in this repo:
 * it lives only in the Pages project (see docs/security.md).
 */
const SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "0x4AAAAAAE6FiYsaj6ZHbag2";
const SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
      remove: (id: string) => void;
    };
  }
}

/**
 * Honeypot. Hidden from sight and from assistive tech, and taken out of the
 * tab order, so no human can reach it — anything that arrives filled in came
 * from a bot that enumerated the DOM. `autoComplete="off"` stops a browser
 * password manager from helpfully filling it and locking a real person out.
 *
 * Named "website" rather than "honeypot" because the name is the only signal a
 * scripted filler has to go on.
 */
export function Honeypot() {
  return (
    <div aria-hidden="true" className="absolute left-[-9999px] top-0 h-0 w-0 overflow-hidden">
      <label htmlFor="website-hp">Website (leave this blank)</label>
      <input
        id="website-hp"
        name="website"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        defaultValue=""
      />
    </div>
  );
}

/**
 * Cloudflare Turnstile widget. Renders nothing when
 * NEXT_PUBLIC_TURNSTILE_SITE_KEY is unset, which keeps the forms working
 * before the widget is created in the Cloudflare dashboard — the Function
 * mirrors that with TURNSTILE_SECRET_KEY. Set both, or neither.
 *
 * Explicit rendering (not the `cf-turnstile` auto-scan) because these forms
 * live in modals that mount before the script loads and persist across several
 * submissions: we need a widget id to reset, since each token is single-use and
 * a second submit with a spent token is refused server-side.
 */
export function Turnstile({
  action,
  onReady,
}: {
  /**
   * Names the form this widget belongs to. The Function checks it against the
   * `action` siteverify returns, so a token minted by the enquiry widget can't
   * be replayed against the job-application endpoint.
   */
  action: string;
  onReady?: (reset: () => void) => void;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);

  useEffect(() => {
    if (!SITE_KEY || !holder.current) return;
    const el = holder.current;
    let cancelled = false;

    const render = () => {
      if (cancelled || !window.turnstile || widgetId.current) return;
      widgetId.current = window.turnstile.render(el, {
        sitekey: SITE_KEY,
        action,
        theme: "light",
        size: "flexible",
      });
      onReady?.(() => window.turnstile?.reset(widgetId.current ?? undefined));
    };

    if (window.turnstile) {
      render();
    } else {
      // One shared <script> for both modals; whichever mounts first adds it.
      let script = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`);
      if (!script) {
        script = document.createElement("script");
        script.src = SCRIPT_SRC;
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", render);
    }

    return () => {
      cancelled = true;
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [action, onReady]);

  if (!SITE_KEY) return null;
  return <div ref={holder} className="mt-5" />;
}
