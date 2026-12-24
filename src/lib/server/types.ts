import type { Context } from "hono";

import type { createDatabase } from "#/lib/database/database.server";
import type { RequestAuth } from "#/lib/server/auth";
import type { createBucketClient } from "#/lib/server/integrations/bucket";
import type { createNotificationClient } from "#/lib/server/integrations/notification";

declare module "hono" {
  interface ContextVariableMap {
    auth: RequestAuth;
    integrations: {
      database: AppDatabase;
      bucket: AppBucket;
      notification: AppNotification;
    };
  }
}

export type AppContext = Context<{ Bindings: Env }>;
export type AppDatabase = ReturnType<typeof createDatabase>;
export type AppBucket = ReturnType<typeof createBucketClient>;
export type AppNotification = ReturnType<typeof createNotificationClient>;
