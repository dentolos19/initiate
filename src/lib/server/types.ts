import type { Context } from "hono";

import type { RequestAuth } from "#/lib/server/auth";
import type { createBucketClient } from "#/lib/server/integrations/bucket";
import type { createNotificationClient } from "#/lib/server/integrations/notification";

declare module "hono" {
  interface ContextVariableMap {
    auth: RequestAuth;
    integrations: {
      bucket: ReturnType<typeof createBucketClient>;
      notification: ReturnType<typeof createNotificationClient>;
    };
  }
}

export type AppContext = Context<{ Bindings: Env }>;
