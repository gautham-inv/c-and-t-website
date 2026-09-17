"use client";

import { useEffect, useRef } from "react";

/**
 * Client-side halves of the anti-abuse controls on the two public forms
 * (EnquiryModal, ApplyModal). Neither of these *is* the control — both are
 * enforced server-side in server/security.js. These only supply the inputs the
 * Function checks, so bypassing them client-side achieves nothing.
 */

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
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
export function Turnstile({ onReady }: { onReady?: (reset: () => void) => void }) {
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
  }, [onReady]);

  if (!SITE_KEY) return null;
  return <div ref={holder} className="mt-5" />;
}
