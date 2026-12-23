import server from "@tanstack/react-start/server-entry";

import { logError, secureResponse } from "#/lib/http.server";
import { createDatabase } from "#/lib/server/integrations/database";
import { deliverNotification, type NotificationMessage } from "#/lib/server/integrations/notification";

export { Messenger } from "#/lib/server/integrations/cloudflare/messenger";
export { Synchronizer } from "#/lib/server/integrations/cloudflare/synchronizer";

export default {
  ...server,
  fetch: async (...args: Parameters<typeof server.fetch>) => secureResponse(await server.fetch(...args)),
  async queue(batch: MessageBatch<NotificationMessage>, env: Env) {
    const database = createDatabase(env.DATABASE);

    for (const message of batch.messages) {
      try {
        await deliverNotification(env, database, message.body);
        message.ack();
      } catch (error) {
        logError("notification_failed", error, { messageId: message.id });
        message.retry();
      }
    }
  },
};
