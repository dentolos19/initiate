import { eq } from "drizzle-orm";
import { Hono } from "hono";
import z from "zod";

import { database } from "#/lib/database/database.server";
import { publicOrganization } from "#/lib/database/query-fragments";
import { orderMilestone } from "#/lib/database/schema";
import { HttpError } from "#/lib/http.server";
import { requireOrderAccess, requireOrderManager } from "#/lib/server/access/orders";

const orderMilestones = new Hono();

/** Rejects a milestone that belongs to another order. */
async function requireMilestone(orderId: string, id: string) {
  const milestone = await database.query.orderMilestone.findFirst({ where: { id, orderId }, columns: { id: true } });
  if (!milestone) throw new HttpError(404, "Milestone not found.");
}

async function getMilestone(id: string) {
  return database.query.orderMilestone.findFirst({ where: { id }, with: { order: true, invoices: true } });
}

const statusSchema = z.enum(["draft", "pending", "in_progress", "completed", "cancelled"]);

// Create a new milestone for an order
orderMilestones.post("/:orderId/milestones", async (c) => {
  const orderId = c.req.param("orderId");

  await requireOrderManager(c, orderId);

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

  return c.json(await getMilestone(createdMilestone.id));
});

// Get all milestones for an order
orderMilestones.get("/:orderId/milestones", async (c) => {
  const orderId = c.req.param("orderId");

  await requireOrderAccess(c, orderId);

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

  await requireOrderAccess(c, orderId);

  const milestone = await database.query.orderMilestone.findFirst({
    where: {
      id: milestoneId,
      orderId,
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

  await requireOrderManager(c, orderId);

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

  await requireMilestone(orderId, milestoneId);

  await database
    .update(orderMilestone)
    .set({
      name: data.name,
      content: data.content,
      status: data.status,
      dueAt: data.dueAt ? new Date(data.dueAt) : undefined,
    })
    .where(eq(orderMilestone.id, milestoneId));

  return c.json(await getMilestone(milestoneId));
});

// Patch a milestone for status updates
orderMilestones.patch("/:orderId/milestones/:milestoneId", async (c) => {
  const orderId = c.req.param("orderId");
  const milestoneId = c.req.param("milestoneId");

  await requireOrderManager(c, orderId);

  const body = await c.req.json();

  const { success, data } = z
    .object({
      status: statusSchema,
    })
    .safeParse(body);

  if (!success) {
    return c.json({ message: "Invalid request body." }, 400);
  }

  await requireMilestone(orderId, milestoneId);

  await database.update(orderMilestone).set({ status: data.status }).where(eq(orderMilestone.id, milestoneId));

  return c.json(await getMilestone(milestoneId));
});

// Delete a milestone
orderMilestones.delete("/:orderId/milestones/:milestoneId", async (c) => {
  const orderId = c.req.param("orderId");
  const milestoneId = c.req.param("milestoneId");

  await requireOrderManager(c, orderId);

  await requireMilestone(orderId, milestoneId);

  await database.delete(orderMilestone).where(eq(orderMilestone.id, milestoneId));

  return c.json({ message: "Milestone deleted." });
});

export default orderMilestones;
