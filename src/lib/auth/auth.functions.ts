import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { env } from "cloudflare:workers";

import { createAuth } from "#/lib/auth/auth.server";
import { TURNSTILE_SITE_KEY } from "#/lib/server/environment";

export const getSession = createServerFn({ method: "GET" }).handler(async () => {
  return createAuth(env.DATABASE).api.getSession({ headers: getRequestHeaders() });
});

// The site key is public: the browser needs it to render the Turnstile widget.
export const getCaptchaSiteKey = createServerFn({ method: "GET" }).handler(async () => TURNSTILE_SITE_KEY);
