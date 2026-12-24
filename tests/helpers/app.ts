import { type Context, Hono } from "hono";

import { handleError } from "#/lib/server/middlewares";

/** Builds an API that trusts `X-Test-User` and `X-Test-Org`, and answers errors the way production does. */
export function createTestApp(createIntegrations?: (context: Context) => unknown) {
  const app = new Hono<{ Bindings: Env }>();
  app.onError(handleError);
  app.use(async (context, next) => {
    context.set("auth", {
      userId: context.req.header("X-Test-User") ?? null,
      orgId: context.req.header("X-Test-Org") ?? null,
    });
    if (createIntegrations) context.set("integrations", createIntegrations(context) as never);
    await next();
  });
  return app;
}
