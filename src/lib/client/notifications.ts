import z from "zod";

import { type BackendRequests, toQuery } from "#/lib/client/request";

const notificationSchema = z.object({
  id: z.string(),
  type: z.string(),
  title: z.string(),
  description: z.string().nullish(),
  content: z.string().nullish(),
  url: z.string().nullish(),
  isRead: z.boolean().default(false),
  isArchived: z.boolean().default(false),
  createdAt: z.string().datetime(),
});

const userNotificationSchema = notificationSchema.extend({
  userId: z.string(),
});

export type Notification = z.infer<typeof notificationSchema>;
export type UserNotification = z.infer<typeof userNotificationSchema>;

export default function createNotificationsClient(requests: BackendRequests) {
  return {
    getUserNotifications: async (filter?: string): Promise<UserNotification[]> => {
      const response = await requests.get(`/notifications?${toQuery({ context: "user", filter })}`);
      return z.array(userNotificationSchema).parse(response);
    },

    archiveUserNotification: async (notificationId: string): Promise<void> => {
      await requests.patch(`/notifications/${notificationId}/archive?context=user`);
    },

    unarchiveUserNotification: async (notificationId: string): Promise<void> => {
      await requests.patch(`/notifications/${notificationId}/unarchive?context=user`);
    },
  };
}
