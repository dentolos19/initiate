// Endpoints that take credentials, which a bot can try again and again.
const LIMITED_PATHS = new Set(["/sign-in/email", "/sign-up/email", "/request-password-reset", "/reset-password"]);

type Limiter = Pick<RateLimit, "limit">;

/**
 * Counts a credential request against its client IP and returns a 429 response once the IP is over the limit. It
 * returns nothing when the request is allowed, is not a credential request, has no client IP (as in `alchemy dev`), or
 * the limiter is missing or fails, so a limiter outage never locks users out.
 */
export async function limitAuthRequest(request: Request, limiter?: Limiter) {
  if (request.method !== "POST" || !limiter) return;

  const path = new URL(request.url).pathname.replace(/^\/api\/auth/, "").replace(/\/+$/, "");
  const key = request.headers.get("cf-connecting-ip");
  if (!LIMITED_PATHS.has(path) || !key) return;

  try {
    const { success } = await limiter.limit({ key });
    if (success) return;
  } catch (error) {
    console.warn("Could not check the authentication rate limit.", error);
    return;
  }

  return Response.json(
    { code: "RATE_LIMITED", message: "Too many attempts. Wait a minute and try again." },
    { headers: { "Retry-After": "60" }, status: 429 },
  );
}
