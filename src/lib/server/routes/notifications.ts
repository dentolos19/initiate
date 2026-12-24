import { and, eq } from "drizzle-orm";
import { type Context, Hono } from "hono";

import { database } from "#/lib/database/database.server";
import { notification, organizationNotification } from "#/lib/database/schema";
import { HttpError } from "#/lib/http.server";
import { getAuth } from "#/lib/server/auth";

const notifications = new Hono();

/** Answers whose notifications the request is about: the organization's, or the person's own. */
function getOwner(c: Context, action: "archive" | "unarchive" | "view") {
  const { orgId, userId } = getAuth(c);
  if (c.req.query("context") === "organization") {
    if (!orgId) throw new HttpError(403, "You must be part of an organization.");
    return { organizationId: orgId, userId: null };
  }
  if (!userId) throw new HttpError(401, `You must be authenticated to ${action} notifications.`);
  return { organizationId: null, userId };
}

function getFilter(filter: string | undefined) {
  if (filter === "all") return {};
  if (filter === "inbox") return { isArchived: false };
  if (filter === "archived") return { isArchived: true };
  return { isRead: true, isArchived: false };
}

async function setArchived(c: Context, id: string, isArchived: boolean) {
  const owner = getOwner(c, isArchived ? "archive" : "unarchive");
  if (owner.organizationId !== null) {
    await database
      .update(organizationNotification)
      .set({ isArchived })
      .where(
        and(eq(organizationNotification.id, id), eq(organizationNotification.organizationId, owner.organizationId)),
      );
  } else {
    await database
      .update(notification)
      .set({ isArchived })
      .where(and(eq(notification.id, id), eq(notification.userId, owner.userId)));
  }
}

// Get notifications
notifications.get("/", async (c) => {
  const owner = getOwner(c, "view");
  const filter = getFilter(c.req.query("filter"));

  return c.json(
    owner.organizationId !== null
      ? await database.query.organizationNotification.findMany({
          where: { organizationId: owner.organizationId, ...filter },
          orderBy: { createdAt: "desc" },
          limit: 200,
        })
      : await database.query.notification.findMany({
          where: { userId: owner.userId, ...filter },
          orderBy: { createdAt: "desc" },
          limit: 200,
        }),
  );
});

// Archive a notification
notifications.patch("/:notificationId/archive", async (c) => {
  await setArchived(c, c.req.param("notificationId"), true);
  return c.json({ message: "Notification archived." });
});

// Unarchive a notification
notifications.patch("/:notificationId/unarchive", async (c) => {
  await setArchived(c, c.req.param("notificationId"), false);
  return c.json({ message: "Notification unarchived." });
});

export default notifications;
