import { and, eq, inArray } from "drizzle-orm";
import { Hono } from "hono";
import z from "zod";

import { database } from "#/lib/database/database.server";
import { publicOrganization, publicUser } from "#/lib/database/query-fragments";
import { order as orderTable, orderInvoice } from "#/lib/database/schema";
import { HttpError } from "#/lib/http.server";
import { canChangeOrderStatus, requireOrderAccess, requireOrderManager } from "#/lib/server/access/orders";
import ServiceCancelledMail from "#/lib/server/mails/cancelled";
import ServiceCompletedMail from "#/lib/server/mails/completed";
import ServiceConfirmedMail from "#/lib/server/mails/confirmed";
import { getFullName, getOrderTitle } from "#/lib/utils";

const orders = new Hono();

async function getOrder(id: string) {
  const order = await database.query.order.findFirst({
    where: { id },
    with: {
      user: publicUser,
      organization: publicOrganization,
      service: { with: { organization: publicOrganization } },
      plan: true,
    },
  });
  if (!order) throw new HttpError(404, "Order not found.");
  return order;
}

// Get order
orders.get("/:id", async (c) => {
  const id = c.req.param("id");
  await requireOrderAccess(c, id);

  return c.json(await getOrder(id));
});

// Update order
orders.put("/:id", async (c) => {
  const id = c.req.param("id");
  const { order: current } = await requireOrderManager(c, id);

  const body = await c.req.json();

  const { success, data } = z
    .object({
      name: z.string().max(300).optional(),
      status: z.string().max(50).optional(),
      description: z.string().max(10_000).optional(),
      instructions: z.string().max(10_000).optional(),
    })
    .safeParse(body);

  if (!success) {
    return c.json({ message: "Invalid request body." }, 400);
  }

  if (data.status !== undefined && data.status !== current.status) {
    return c.json({ message: "Use the order status endpoint to change status." }, 400);
  }
  if (data.name === undefined && data.description === undefined && data.instructions === undefined) {
    return c.json({ message: "No order changes provided." }, 400);
  }

  await database
    .update(orderTable)
    .set({ name: data.name, description: data.description, instructions: data.instructions })
    .where(eq(orderTable.id, id));

  return c.json(await getOrder(id));
});

// Update order's status
orders.patch("/:id/status", async (c) => {
  const { notification } = c.var.integrations;

  const id = c.req.param("id");
  const { access, order: current } = await requireOrderAccess(c, id);

  const body = await c.req.json();

  const { success, data } = z
    .object({
      status: z.enum(["draft", "pending", "proposed", "confirmed", "completed", "cancelled", "rejected"]),
    })
    .safeParse(body);

  if (!success) {
    return c.json({ message: "Invalid request body." }, 400);
  }

  if (data.status === current.status || !canChangeOrderStatus(access, current.status, data.status)) {
    return c.json({ message: "This order status change is not allowed." }, 403);
  }

  const updated = await database
    .update(orderTable)
    .set(data)
    .where(and(eq(orderTable.id, id), eq(orderTable.status, current.status)))
    .returning({ id: orderTable.id });
  if (!updated.length) return c.json({ message: "Order changed. Please refresh and try again." }, 409);

  // An order made from a proposal has no service, so it goes by its own name and organization.
  const order = await getOrder(id);
  const orderName = getOrderTitle(order);
  const customer = order.user ? getFullName(order.user) : "Unknown";
  const provider = order.organization ?? order.service?.organization;

  if (order.status === "confirmed") {
    await database
      .update(orderInvoice)
      .set({ status: "open" })
      .where(and(eq(orderInvoice.orderId, order.id), eq(orderInvoice.status, "draft")));

    if (order.user) {
      await notification.queueNotification([order.user.id], {
        title: "Service Confirmed",
        description: `Your service "${orderName}" has been confirmed and will start soon.`,
        url: `/manage/orders/${order.id}`,
        content: ServiceConfirmedMail({
          userName: customer,
          serviceName: orderName,
          serviceProvider: provider?.name ?? "Unknown",
          orderNumber: order.id,
          startDate: new Date().toLocaleDateString(),
        }),
      });
    }

    if (provider) {
      await notification.queueNotification([provider.id], {
        title: "Service Order Confirmed",
        description: `A service order for "${orderName}" has been confirmed.`,
        url: `/manage/organization/orders/${order.id}`,
        content: `A service order has been confirmed by ${customer} for the service "${orderName}". The order ID is ${order.id}. Please prepare to start the service as soon as possible.`,
      });
    }
  } else if (order.status === "completed") {
    if (order.user) {
      await notification.queueNotification([order.user.id], {
        title: "Service Completed",
        description: `Your service "${orderName}" has been completed successfully!`,
        url: `/manage/orders/${order.id}`,
        content: ServiceCompletedMail({
          userName: customer,
          serviceName: orderName,
          serviceProvider: provider?.name ?? "Unknown",
          orderNumber: order.id,
          completionDate: new Date().toLocaleDateString(),
        }),
      });
    }

    if (provider) {
      await notification.queueNotification([provider.id], {
        title: "Service Order Completed",
        description: `A service order for "${orderName}" has been completed.`,
        url: `/manage/organization/orders/${order.id}`,
        content: `A service order has been completed by ${customer} for the service "${orderName}". The order ID is ${order.id}.`,
      });
    }
  } else if (order.status === "cancelled") {
    await database
      .update(orderInvoice)
      .set({ status: "void" })
      .where(and(eq(orderInvoice.orderId, order.id), inArray(orderInvoice.status, ["draft", "open"])));

    if (order.user) {
      await notification.queueNotification([order.user.id], {
        title: "Service Order Cancelled",
        description: `Your service order for "${orderName}" has been cancelled.`,
        url: `/manage/orders/${order.id}`,
        content: ServiceCancelledMail({
          userName: customer,
          serviceName: orderName,
          orderNumber: order.id,
        }),
      });
    }

    if (provider) {
      await notification.queueNotification([provider.id], {
        title: "Service Order Cancelled",
        description: `A service order for "${orderName}" has been cancelled.`,
        url: `/manage/organization/orders/${order.id}`,
        content: `A service order has been cancelled by ${customer} for the service "${orderName}". The order ID is ${order.id}. Please update your records accordingly.`,
      });
    }
  }
  // TODO: Tell the provider when a buyer rejects a proposed order. Nobody is notified of that yet.

  return c.json(order);
});

export default orders;
