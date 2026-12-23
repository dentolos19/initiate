import { createFileRoute } from "@tanstack/react-router";
import { env } from "cloudflare:workers";

import { createAuth } from "#/lib/auth/auth.server";
import { limitAuthRequest } from "#/lib/rate-limit.server";

async function handle(request: Request) {
  return (await limitAuthRequest(request, env.AUTH_LIMITER)) ?? createAuth(env.DATABASE).handler(request);
}

export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      GET: ({ request }) => handle(request),
      POST: ({ request }) => handle(request),
    },
  },
});
