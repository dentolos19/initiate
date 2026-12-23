import type { Context } from "hono";
import { createMiddleware } from "hono/factory";

import { HttpError, logError } from "#/lib/http.server.js";
import { withinLimit } from "#/lib/rate-limit.server.js";
import { createAuth, getAuth } from "#/lib/server/integrations/auth.js";
import { createDatabase } from "#/lib/server/integrations/database.js";
import { resolveOrganizationAccess } from "#/lib/server/lib/organization-access.js";
import { getCallerKey } from "#/lib/server/lib/utils.js";

export function createSessionMiddleware() {
  return createMiddleware<{ Bindings: Env }>(async (c, next) => {
    const session = await createAuth(c.env.DATABASE).api.getSession({
      headers: c.req.raw.headers,
    });
    const requestedOrganizationId = c.req.header("X-Organization-ID");
    const userId = session?.user.id ?? null;
    const organization = await resolveOrganizationAccess(
      userId,
      requestedOrganizationId,
      session?.session.activeOrganizationId ?? null,
      async (userId, organizationId) =>
        Boolean(
          await createDatabase(c.env.DATABASE).query.authMember.findFirst({
            where: { userId, organizationId },
            columns: { id: true },
          }),
        ),
    );
    if (organization.denied) {
      return c.json({ message: "You are not a member of this organization." }, userId ? 403 : 401);
    }

    c.set("auth", {
      userId,
      orgId: organization.organizationId,
    });

    await next();
  });
}

export function createAuthMiddleware(allowedPaths?: string[]) {
  return createMiddleware(async (c, next) => {
    // Check if the request path is in the allowed paths
    const isAllowed = allowedPaths?.some((allowedPath) => c.req.path.endsWith(allowedPath));

    if (isAllowed) {
      // Allow requests to the allowed paths
      return next();
    }

    // Get authentication information
    const auth = getAuth(c);

    if (!auth?.userId) {
      // Block unauthenticated requests
      return c.json({ message: "Unauthorized." }, 401);
    }

    // Allow authenticated requests
    await next();
  });
}

/** Rejects a caller that spends too much on a paid or heavy operation. */
export function createLimitMiddleware(name: "AI_LIMIT" | "SEARCH_LIMIT" | "UPLOAD_LIMIT") {
  return createMiddleware<{ Bindings: Env }>(async (c, next) => {
    if (await withinLimit(c.env[name], getCallerKey(c))) return next();
    return c.json({ message: "Too many requests. Wait a minute and try again." }, 429, { "Retry-After": "60" });
  });
}

/** Answers with the message of an expected error, and with a generic one for anything else. */
export function handleError(error: Error, c: Context) {
  if (error instanceof HttpError) return c.json({ message: error.message }, error.status);
  logError("request_failed", error, { method: c.req.method, path: c.req.path });
  // `c.req.json()` throws a syntax error when the body is not JSON.
  if (error instanceof SyntaxError) return c.json({ message: "Invalid request body." }, 400);
  return c.json({ message: "Something went wrong. Try again." }, 500);
}
