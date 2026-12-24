import { useEffect, useRef } from "react";

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type TurnstileApi = {
  remove: (widgetId: string) => void;
  render: (container: HTMLElement, options: Record<string, unknown>) => string;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<TurnstileApi> | undefined;

function loadTurnstile() {
  scriptPromise ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile is missing.")));
    script.onerror = () => {
      scriptPromise = undefined;
      reject(new Error("Could not load Turnstile."));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/** Renders a Cloudflare Turnstile widget and reports its token, or `undefined` once the token expires or fails. */
export function Turnstile({
  onError,
  onToken,
  siteKey,
}: {
  onError?: () => void;
  onToken: (token?: string) => void;
  siteKey: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const report = useRef(onToken);
  const fail = useRef(onError);
  report.current = onToken;
  fail.current = onError;

  useEffect(() => {
    let widgetId: string | undefined;
    let active = true;

    loadTurnstile()
      .then((turnstile) => {
        if (!active || !container.current) return;
        widgetId = turnstile.render(container.current, {
          callback: (token: string) => report.current(token),
          "error-callback": () => {
            report.current(undefined);
            fail.current?.();
          },
          "expired-callback": () => report.current(undefined),
          sitekey: siteKey,
        });
      })
      .catch((error) => {
        console.error("Failed to load the captcha.", error);
        if (active) fail.current?.();
      });

    return () => {
      active = false;
      if (widgetId) window.turnstile?.remove(widgetId);
    };
  }, [siteKey]);

  return <div ref={container} />;
}
