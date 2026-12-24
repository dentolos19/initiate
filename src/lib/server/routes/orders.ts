import { and, eq, inArray } from "drizzle-orm";
import { Hono } from "hono";
import z from "zod";

import { publicOrganization, publicUser } from "#/lib/database/query-fragments.js";
import { order as orderTable, orderInvoice } from "#/lib/database/schema.js";
import ServiceCancelledMail from "#/lib/server/components/service-cancelled-mail.js";
import ServiceCompletedMail from "#/lib/server/components/service-completed-mail.js";
import ServiceConfirmedMail from "#/lib/server/components/service-confirmed-mail.js";
import { getAuth } from "#/lib/server/integrations/auth.js";
import { database } from "#/lib/server/integrations/database.js";
import { canChangeOrderStatus, getOrderAccess } from "#/lib/server/lib/order-access.js";
import { getOrderTitle } from "#/lib/utils.js";

const orders = new Hono();

// Get order
orders.get("/:id", async (c) => {
  const id = c.req.param("id");
  if (!getAuth(c).userId) return c.json({ message: "Please login." }, 401);
  if (!(await getOrderAccess(c, id))) return c.json({ message: "Order not found." }, 404);

  const order = await database.query.order.findFirst({
    where: {
      id: id,
    },
    with: {
      user: publicUser,
      service: {
        with: {
          organization: publicOrganization,
        },
      },
      plan: true,
      organization: publicOrganization,
    },
  });

  if (!order) {
    return c.json({ message: "Order not found." }, 404);
  }

  return c.json(order);
});

// Update order
orders.put("/:id", async (c) => {
  const auth = getAuth(c);

  if (!auth?.userId) {
    return c.json({ message: "Please login." }, 401);
  }

  const id = c.req.param("id");
  const authorized = await getOrderAccess(c, id);
  if (!authorized) return c.json({ message: "Order not found." }, 404);
  if (!authorized.access.provider && !authorized.access.admin) return c.json({ message: "Unauthorized." }, 403);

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

  if (data.status !== undefined && data.status !== authorized.order.status) {
    return c.json({ message: "Use the order status endpoint to change status." }, 400);
  }
  if (data.name === undefined && data.description === undefined && data.instructions === undefined) {
    return c.json({ message: "No order changes provided." }, 400);
  }

  await database
    .update(orderTable)
    .set({ name: data.name, description: data.description, instructions: data.instructions })
    .where(eq(orderTable.id, id));
  const order = await database.query.order.findFirst({
    where: { id },
    with: {
      user: publicUser,
      organization: publicOrganization,
      service: {
        with: {
          organization: publicOrganization,
        },
      },
      plan: true,
    },
  });

  if (!order) {
    return c.json({ message: "Order not found." }, 404);
  }

  return c.json(order);
});

// Update order's status
orders.patch("/:id/status", async (c) => {
  const { notification } = c.var.integrations;

  const auth = getAuth(c);

  if (!auth?.userId) {
    return c.json({ message: "Please login." }, 401);
  }

  const id = c.req.param("id");
  const authorized = await getOrderAccess(c, id);
  if (!authorized) return c.json({ message: "Order not found." }, 404);

  const body = await c.req.json();

  const { success, data } = z
    .object({
      status: z.enum(["draft", "pending", "proposed", "confirmed", "completed", "cancelled", "rejected"]),
    })
    .safeParse(body);

  if (!success) {
    return c.json({ message: "Invalid request body." }, 400);
  }

  if (
    data.status === authorized.order.status ||
    !canChangeOrderStatus(authorized.access, authorized.order.status, data.status)
  ) {
    return c.json({ message: "This order status change is not allowed." }, 403);
  }

  const updated = await database
    .update(orderTable)
    .set(data)
    .where(and(eq(orderTable.id, id), eq(orderTable.status, authorized.order.status)))
    .returning({ id: orderTable.id });
  if (!updated.length) return c.json({ message: "Order changed. Please refresh and try again." }, 409);
  const order = await database.query.order.findFirst({
    where: { id },
    with: {
      user: publicUser,
      organization: publicOrganization,
      service: {
        with: {
          organization: publicOrganization,
        },
      },
      plan: true,
    },
  });

  if (!order) {
    return c.json({ message: "Order not found." }, 404);
  }

  // An order made from a proposal has no service, so it goes by its own name and organization.
  const orderName = getOrderTitle(order);
  const provider = order.organization ?? order.service?.organization;

  if (order.status === "confirmed") {
    await database
      .update(orderInvoice)
      .set({ status: "open" })
      .where(and(eq(orderInvoice.orderId, order.id), eq(orderInvoice.status, "draft")));

    if (order.user) {
      // Send notification to user
      // TODO: Improve this email
      await notification.queueNotification([order.user.id], {
        title: "Service Confirmed",
        description: `Your service "${orderName}" has been confirmed and will start soon.`,
        url: `/manage/orders/${order.id}`,
        content: ServiceConfirmedMail({
          userName: order.user ? `${order.user.firstName} ${order.user.lastName ?? ""}`.trim() : "Unknown",
          serviceName: orderName,
          serviceProvider: provider?.name ?? "Unknown",
          orderNumber: order.id,
          startDate: new Date().toLocaleDateString(), // Could be more specific if available
          estimatedCompletion: "To be determined", // Could be more specific if available
          providerContact: undefined, // Can be added if available
          nextSteps: "The service provider will contact you shortly with next steps.",
        }),
      });
    }

    if (provider) {
      // Send notification to organization
      // TODO: Improve this email
      await notification.queueNotification([provider.id], {
        title: "Service Order Confirmed",
        description: `A service order for "${orderName}" has been confirmed.`,
        url: `/manage/organization/orders/${order.id}`,
        content: `A service order has been confirmed by ${order.user ? `${order.user.firstName} ${order.user.lastName ?? ""}`.trim() : "Unknown"} for the service "${orderName}". The order ID is ${order.id}. Please prepare to start the service as soon as possible.`,
      });
    }
  } else if (order.status === "completed") {
    if (order.user) {
      // Send notification to user
      // TODO: Improve this email
      await notification.queueNotification([order.user.id], {
        title: "Service Completed",
        description: `Your service "${orderName}" has been completed successfully!`,
        url: `/manage/orders/${order.id}`,
        content: ServiceCompletedMail({
          userName: `${order.user.firstName} ${order.user.lastName ?? ""}`.trim(),
          serviceName: orderName,
          serviceProvider: provider?.name ?? "Unknown",
          orderNumber: order.id,
          completionDate: new Date().toLocaleDateString(),
          deliverables: undefined, // Can be added if available
          reviewLink: undefined, // Can be added if review system is implemented
        }),
      });
    }

    if (provider) {
      // Send notification to organization
      // TODO: Improve this email
      await notification.queueNotification([provider.id], {
        title: "Service Order Completed",
        description: `A service order for "${orderName}" has been completed.`,
        url: `/manage/organization/orders/${order.id}`,
        content: `A service order has been completed by ${order.user ? `${order.user.firstName} ${order.user.lastName ?? ""}`.trim() : "Unknown"} for the service "${orderName}". The order ID is ${order.id}.`,
      });
    }
  } else if (order.status === "cancelled") {
    await database
      .update(orderInvoice)
      .set({ status: "void" })
      .where(and(eq(orderInvoice.orderId, order.id), inArray(orderInvoice.status, ["draft", "open"])));

    if (order.user) {
      // Send notification to user
      // TODO: Improve this email
      await notification.queueNotification([order.user.id], {
        title: "Service Order Cancelled",
        description: `Your service order for "${orderName}" has been cancelled.`,
        url: `/manage/orders/${order.id}`,
        content: ServiceCancelledMail({
          userName: `${order.user.firstName} ${order.user.lastName ?? ""}`.trim(),
          serviceName: orderName,
          orderNumber: order.id,
          cancellationReason: undefined, // Can be added if provided
        }),
      });
    }

    if (provider) {
      // Send notification to organization
      // TODO: Improve this email
      await notification.queueNotification([provider.id], {
        title: "Service Order Cancelled",
        description: `A service order for "${orderName}" has been cancelled.`,
        url: `/manage/organization/orders/${order.id}`,
        content: `A service order has been cancelled by ${order.user ? `${order.user.firstName} ${order.user.lastName ?? ""}`.trim() : "Unknown"} for the service "${orderName}". The order ID is ${order.id}. Please update your records accordingly.`,
      });
    }
  } else if (order.status === "rejected") {
    // TODO: Send notification to buyer
  }

  return c.json(order);
});

export default orders;
