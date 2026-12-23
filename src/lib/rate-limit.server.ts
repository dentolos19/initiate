// Endpoints that take credentials, which a bot can try again and again.
const LIMITED_PATHS = new Set([
  "/change-password",
  "/request-password-reset",
  "/reset-password",
  "/sign-in/email",
  "/sign-up/email",
]);

type Limiter = Pick<RateLimit, "limit">;

/** Counts a request against its key. A missing or failing limiter allows the request, so an outage never blocks users. */
export async function withinLimit(limiter: Limiter | undefined, key: string) {
  if (!limiter) return true;
  try {
    return (await limiter.limit({ key })).success;
  } catch (error) {
    console.error(JSON.stringify({ event: "rate_limit_failed", reason: String(error) }));
    return true;
  }
}

/** Returns a 429 response when a client IP sent too many credential requests. `alchemy dev` sends no IP. */
export async function limitAuthRequest(request: Request, limiter?: Limiter) {
  if (request.method !== "POST") return;

  const path = new URL(request.url).pathname.replace(/^\/api\/auth/, "").replace(/\/+$/, "");
  const ip = request.headers.get("cf-connecting-ip");
  if (!ip || !LIMITED_PATHS.has(path) || (await withinLimit(limiter, ip))) return;

  return Response.json(
    { code: "RATE_LIMITED", message: "Too many attempts. Wait a minute and try again." },
    { headers: { "Retry-After": "60" }, status: 429 },
  );
}
