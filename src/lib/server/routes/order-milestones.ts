import { eq } from "drizzle-orm";
import { Hono } from "hono";
import z from "zod";

import { publicOrganization } from "#/lib/database/query-fragments.js";
import { orderMilestone } from "#/lib/database/schema.js";
import { getAuth } from "#/lib/server/integrations/auth.js";
import { database } from "#/lib/server/integrations/database.js";
import { getOrderAccess } from "#/lib/server/lib/order-access.js";

const orderMilestones = new Hono();

const statusSchema = z.enum(["draft", "pending", "in_progress", "completed", "cancelled"]);

// Create a new milestone for an order
orderMilestones.post("/:orderId/milestones", async (c) => {
  const orderId = c.req.param("orderId");

  if (!getAuth(c).userId) {
    return c.json({ message: "Please login." }, 401);
  }
  const authorized = await getOrderAccess(c, orderId);
  if (!authorized) return c.json({ message: "Order not found." }, 404);
  if (!authorized.access.provider && !authorized.access.admin) return c.json({ message: "Unauthorized." }, 403);

  const body = await c.req.json();

  const { success, data } = z
    .object({
      name: z.string().trim().min(1).max(300),
      content: z.string().max(50_000).optional(),
      status: statusSchema.default("draft"),
      dueAt: z.string().datetime().optional(),
    })
    .safeParse(body);

  if (!success) {
    return c.json({ message: "Invalid request body." }, 400);
  }

  const order = await database.query.order.findFirst({
    where: {
      id: orderId,
    },
    with: {
      service: {
        with: {
          organization: publicOrganization,
        },
      },
    },
  });

  if (!order) {
    return c.json({ message: "Order not found." }, 404);
  }

  const [createdMilestone] = await database
    .insert(orderMilestone)
    .values({
      orderId,
      name: data.name,
      content: data.content,
      status: data.status,
      dueAt: data.dueAt ? new Date(data.dueAt) : null,
    })
    .returning({ id: orderMilestone.id });
  const milestone = await database.query.orderMilestone.findFirst({
    where: { id: createdMilestone.id },
    with: {
      order: true,
      invoices: true,
    },
  });

  return c.json(milestone);
});

// Get all milestones for an order
orderMilestones.get("/:orderId/milestones", async (c) => {
  const orderId = c.req.param("orderId");

  if (!getAuth(c).userId) {
    return c.json({ message: "Please login." }, 401);
  }
  if (!(await getOrderAccess(c, orderId))) return c.json({ message: "Order not found." }, 404);

  const order = await database.query.order.findFirst({
    where: { id: orderId },
    with: {
      service: {
        with: {
          organization: publicOrganization,
        },
      },
    },
  });

  if (!order) {
    return c.json({ message: "Order not found." }, 404);
  }

  const milestones = await database.query.orderMilestone.findMany({
    where: {
      orderId,
    },
    orderBy: {
      createdAt: "asc",
    },
    with: {
      invoices: true,
    },
  });

  return c.json(milestones);
});

// Get a specific milestone
orderMilestones.get("/:orderId/milestones/:milestoneId", async (c) => {
  const orderId = c.req.param("orderId");
  const milestoneId = c.req.param("milestoneId");

  if (!getAuth(c).userId) {
    return c.json({ message: "Please login." }, 401);
  }
  if (!(await getOrderAccess(c, orderId))) return c.json({ message: "Order not found." }, 404);

  const milestone = await database.query.orderMilestone.findFirst({
    where: {
      id: milestoneId,
      orderId: orderId,
    },
    with: {
      order: {
        with: {
          service: {
            with: {
              organization: publicOrganization,
            },
          },
        },
      },
      invoices: true,
    },
  });

  if (!milestone) {
    return c.json({ message: "Milestone not found." }, 404);
  }

  return c.json(milestone);
});

// Update a milestone
orderMilestones.put("/:orderId/milestones/:milestoneId", async (c) => {
  const orderId = c.req.param("orderId");
  const milestoneId = c.req.param("milestoneId");

  if (!getAuth(c).userId) {
    return c.json({ message: "Please login." }, 401);
  }
  const authorized = await getOrderAccess(c, orderId);
  if (!authorized) return c.json({ message: "Order not found." }, 404);
  if (!authorized.access.provider && !authorized.access.admin) return c.json({ message: "Unauthorized." }, 403);

  const body = await c.req.json();

  const { success, data } = z
    .object({
      name: z.string().trim().min(1).max(300),
      content: z.string().max(50_000).optional(),
      status: statusSchema.optional(),
      dueAt: z.string().datetime().optional(),
    })
    .safeParse(body);

  if (!success) {
    return c.json({ message: "Invalid request body." }, 400);
  }

  const milestone = await database.query.orderMilestone.findFirst({
    where: {
      id: milestoneId,
      orderId: orderId,
    },
    with: {
      order: {
        with: {
          service: {
            with: {
              organization: publicOrganization,
            },
          },
        },
      },
    },
  });

  if (!milestone) {
    return c.json({ message: "Milestone not found." }, 404);
  }

  await database
    .update(orderMilestone)
    .set({
      name: data.name,
      content: data.content,
      status: data.status ?? milestone.status,
      dueAt: data.dueAt ? new Date(data.dueAt) : milestone.dueAt,
    })
    .where(eq(orderMilestone.id, milestoneId));
  const updatedMilestone = await database.query.orderMilestone.findFirst({
    where: { id: milestoneId },
    with: {
      order: true,
      invoices: true,
    },
  });

  return c.json(updatedMilestone);
});

// Patch a milestone for status updates
orderMilestones.patch("/:orderId/milestones/:milestoneId", async (c) => {
  const orderId = c.req.param("orderId");
  const milestoneId = c.req.param("milestoneId");

  if (!getAuth(c).userId) {
    return c.json({ message: "Please login." }, 401);
  }
  const authorized = await getOrderAccess(c, orderId);
  if (!authorized) return c.json({ message: "Order not found." }, 404);
  if (!authorized.access.provider && !authorized.access.admin) return c.json({ message: "Unauthorized." }, 403);

  const body = await c.req.json();

  const { success, data } = z
    .object({
      status: statusSchema,
    })
    .safeParse(body);

  if (!success) {
    return c.json({ message: "Invalid request body." }, 400);
  }

  const existingMilestone = await database.query.orderMilestone.findFirst({
    where: {
      id: milestoneId,
      orderId: orderId,
    },
    columns: {
      id: true,
    },
  });

  if (!existingMilestone) {
    return c.json({ message: "Milestone not found." }, 404);
  }

  await database.update(orderMilestone).set({ status: data.status }).where(eq(orderMilestone.id, existingMilestone.id));
  const milestone = await database.query.orderMilestone.findFirst({
    where: { id: existingMilestone.id },
    with: {
      order: true,
      invoices: true,
    },
  });

  return c.json(milestone);
});

// Delete a milestone
orderMilestones.delete("/:orderId/milestones/:milestoneId", async (c) => {
  const orderId = c.req.param("orderId");
  const milestoneId = c.req.param("milestoneId");

  if (!getAuth(c).userId) {
    return c.json({ message: "Please login." }, 401);
  }
  const authorized = await getOrderAccess(c, orderId);
  if (!authorized) return c.json({ message: "Order not found." }, 404);
  if (!authorized.access.provider && !authorized.access.admin) return c.json({ message: "Unauthorized." }, 403);

  const milestone = await database.query.orderMilestone.findFirst({
    where: {
      id: milestoneId,
      orderId: orderId,
    },
    columns: {
      id: true,
    },
  });

  if (!milestone) {
    return c.json({ message: "Milestone not found." }, 404);
  }

  await database.delete(orderMilestone).where(eq(orderMilestone.id, milestone.id));

  return c.json({ message: "Milestone deleted." });
});

export default orderMilestones;
