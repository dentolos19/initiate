import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";

import type { AppDatabase } from "#/lib/database/database.server";
import { notification } from "#/lib/database/schema";
import { logError } from "#/lib/http.server";
import { EMAIL_FROM_ADDRESS, EMAIL_FROM_NAME } from "#/lib/server/environment";
import type { AppContext } from "#/lib/server/types";

export type NotificationMessage = {
  audience: string[];
  data: {
    title: string;
    description?: string;
    content?: string;
    /** The page in the app that this is about, such as `/manage/orders/<id>`. */
    url?: string;
  };
};

type NotificationInput = Omit<NotificationMessage["data"], "content"> & { content?: ReactNode };

export async function deliverNotification(env: Env, database: AppDatabase, message: NotificationMessage) {
  const directUsers = await database.query.user.findMany({ where: { id: { in: message.audience } } });
  const memberships = await database.query.authMember.findMany({
    where: { organizationId: { in: message.audience } },
    with: { user: true },
  });
  const memberUsers = memberships.flatMap((membership) => membership.user ?? []);
  const recipients = [...new Map([...directUsers, ...memberUsers].map((user) => [user.id, user])).values()];

  // D1 binds at most 100 values per query, so many recipients need several inserts.
  for (let index = 0; index < recipients.length; index += 10) {
    await database.insert(notification).values(
      recipients.slice(index, index + 10).map((user) => ({
        userId: user.id,
        title: message.data.title,
        description: message.data.description,
        content: message.data.content,
        url: message.data.url,
        type: "general",
      })),
    );
  }

  // The notifications are saved by now. Retrying for one failed email would send all the others again.
  const addressed = recipients.flatMap((user) => {
    const address = user.email ?? user.emails?.[0];
    return address ? [{ address, userId: user.id }] : [];
  });
  const results = await Promise.allSettled(
    addressed.map(({ address }) =>
      env.EMAIL.send({
        from: { email: EMAIL_FROM_ADDRESS, name: EMAIL_FROM_NAME },
        to: address,
        subject: message.data.title,
        text: message.data.description ?? message.data.title,
        html: message.data.content,
      }),
    ),
  );
  for (const [index, result] of results.entries()) {
    if (result.status === "rejected") {
      logError("notification_email_failed", result.reason, { userId: addressed[index].userId });
    }
  }
}

export function createNotificationClient(context: AppContext) {
  return {
    /** Queues an in-app notification and an email. React escapes the content, which often holds names users chose. */
    async queueNotification(audience: string[], data: NotificationInput) {
      const { content, ...details } = data;
      await context.env.NOTIFICATIONS.send({ audience, data: { ...details, content: renderToString(content) } });
    },
  };
}
