import { and, eq, ne } from "drizzle-orm";
import { Hono } from "hono";
import z from "zod";

import { order as orderTable, orderInvoice, servicePlan } from "#/lib/database/schema.js";
import ServiceOrderedUserMail from "#/lib/server/components/service-ordered-user-mail.js";
import { database } from "#/lib/server/integrations/database.js";
import { createPaymentReference, ensurePaymentAccount } from "#/lib/server/lib/payments.js";
import { priceSchema } from "#/lib/server/lib/schema.js";
import { findVisibleService } from "#/lib/server/lib/service-access.js";
import { getOrganization, getUser } from "#/lib/server/lib/utils.js";
import { formatAmount } from "#/lib/utils.js";

const servicePlans = new Hono();

const planDetails = {
  name: z.string().trim().min(1).max(200),
  description: z.string().max(5000).optional(),
  status: z.enum(["active", "inactive"]).optional(),
  default: z.boolean().optional(),
};
const forbidden = { message: "Only members of the service's organization can change its plans." };

function toPriceData(name: string, data: z.infer<typeof priceSchema>) {
  if (data.type === "one_time") return { ...data, nickname: name };
  if (data.type === "recurring" || data.type === "metered") {
    return {
      type: "recurring" as const,
      currency: data.currency,
      nickname: name,
      unit_amount: data.unit_amount,
      recurring: {
        interval: data.interval,
        interval_count: 1,
        usage_type: data.type === "metered" ? "metered" : "licensed",
      },
    };
  }
  return {
    type: "tiered" as const,
    currency: data.currency,
    nickname: name,
    tiers_mode: "volume" as const,
    tiers: data.tiers,
    recurring: { interval: "month" as const, interval_count: 1, usage_type: "licensed" as const },
  };
}

servicePlans.post("/:serviceId/plans", async (c) => {
  const user = await getUser(c);
  const organization = await getOrganization(c);
  if (!user || !organization) return c.json({ message: "Unauthorized." }, 401);

  const service = await database.query.service.findFirst({ where: { id: c.req.param("serviceId") } });
  if (!service) return c.json({ message: "Service not found." }, 404);
  if (service.organizationId !== organization.id) return c.json(forbidden, 403);

  const parsed = z.object({ ...planDetails, data: priceSchema }).safeParse(await c.req.json());
  if (!parsed.success) return c.json({ message: "Invalid request body." }, 400);

  const priceData = toPriceData(parsed.data.name, parsed.data.data);
  const amount = "unit_amount" in priceData ? priceData.unit_amount : (priceData.tiers[0]?.unit_amount ?? 0);
  const [plan] = await database
    .insert(servicePlan)
    .values({
      serviceId: service.id,
      name: parsed.data.name,
      description: parsed.data.description,
      status: parsed.data.status ?? "active",
      default: parsed.data.default ?? false,
      type: priceData.type,
      currency: priceData.currency,
      amount,
      priceReference: createPaymentReference("price"),
      priceData,
    })
    .returning();

  if (plan.default) {
    await database
      .update(servicePlan)
      .set({ default: false })
      .where(and(eq(servicePlan.serviceId, service.id), ne(servicePlan.id, plan.id)));
  }
  return c.json(plan);
});

servicePlans.get("/:serviceId/plans/:planId", async (c) => {
  const { serviceId, planId } = c.req.param();
  const plan =
    (await findVisibleService(c, serviceId)) &&
    (await database.query.servicePlan.findFirst({ where: { id: planId, serviceId } }));
  return plan ? c.json(plan) : c.json({ message: "Service plan not found." }, 404);
});

servicePlans.put("/:serviceId/plans/:planId", async (c) => {
  const user = await getUser(c);
  const organization = await getOrganization(c);
  if (!user || !organization) return c.json({ message: "Unauthorized." }, 401);

  const { serviceId, planId } = c.req.param();
  const service = await database.query.service.findFirst({ where: { id: serviceId } });
  const existingPlan = await database.query.servicePlan.findFirst({ where: { id: planId, serviceId } });
  if (!service || !existingPlan) return c.json({ message: "Service plan not found." }, 404);
  if (service.organizationId !== organization.id) return c.json(forbidden, 403);

  const parsed = z
    .object({
      ...planDetails,
      name: planDetails.name.optional(),
      type: z.literal("one_time").optional(),
      currency: z.string().length(3).optional(),
      amount: z.number().positive().max(1_000_000).optional(),
    })
    .safeParse(await c.req.json());
  if (!parsed.success) return c.json({ message: "Invalid request body." }, 400);

  const { type, currency, amount, ...details } = parsed.data;
  if (existingPlan.type !== "one_time" && (type || currency || amount)) {
    return c.json({ message: "Only one-time prices can be changed." }, 400);
  }
  const price =
    existingPlan.type === "one_time"
      ? {
          type: "one_time" as const,
          currency: currency ?? existingPlan.currency,
          nickname: details.name ?? existingPlan.name,
          unit_amount: amount ? Math.round(amount * 100) : existingPlan.amount,
        }
      : null;

  const [plan] = await database
    .update(servicePlan)
    .set({
      ...details,
      ...(price && { currency: price.currency, amount: price.unit_amount, priceData: price }),
    })
    .where(eq(servicePlan.id, planId))
    .returning();

  if (plan.default) {
    await database
      .update(servicePlan)
      .set({ default: false })
      .where(and(eq(servicePlan.serviceId, serviceId), ne(servicePlan.id, planId)));
  }
  return c.json(plan);
});

servicePlans.delete("/:serviceId/plans/:planId", async (c) => {
  const user = await getUser(c);
  const organization = await getOrganization(c);
  if (!user || !organization) return c.json({ message: "Unauthorized." }, 401);

  const { serviceId, planId } = c.req.param();
  const service = await database.query.service.findFirst({ where: { id: serviceId } });
  if (!service) return c.json({ message: "Service not found." }, 404);
  if (service.organizationId !== organization.id) return c.json(forbidden, 403);

  await database.delete(servicePlan).where(and(eq(servicePlan.id, planId), eq(servicePlan.serviceId, serviceId)));
  return c.json({ message: "Service plan deleted." });
});

servicePlans.post("/:serviceId/plans/:planId/order", async (c) => {
  const { notification } = c.var.integrations;
  const user = await getUser(c);
  if (!user) return c.json({ message: "Unauthorized." }, 401);

  const parsed = z.object({ instructions: z.string().max(10_000).optional() }).safeParse(await c.req.json());
  if (!parsed.success) return c.json({ message: "Invalid request body." }, 400);

  const { serviceId, planId } = c.req.param();
  const service = await database.query.service.findFirst({
    where: { id: serviceId },
    with: { organization: true },
  });
  if (!service?.organization || service.status === "draft") return c.json({ message: "Service not found." }, 404);

  const plan = await database.query.servicePlan.findFirst({ where: { id: planId, serviceId } });
  if (!plan?.priceData || plan.status === "inactive" || plan.amount <= 0)
    return c.json({ message: "Service plan does not have a valid price." }, 400);

  const paymentAccountId = await ensurePaymentAccount(service.organization.id, service.organization.paymentAccountId);
  const [order] = await database
    .insert(orderTable)
    .values({
      userId: user.id,
      serviceId: service.id,
      planId: plan.id,
      organizationId: service.organization.id,
      name: `${service.name} — ${plan.name}`,
      description: plan.description,
      instructions: parsed.data.instructions,
      status: "pending",
    })
    .returning();

  const [invoice] = await database
    .insert(orderInvoice)
    .values({
      userId: user.id,
      orderId: order.id,
      paymentAccountId,
      customerReference: createPaymentReference("customer"),
      reference: createPaymentReference("invoice"),
      status: "open",
      currency: plan.currency,
      amount: plan.amount,
      description: `${service.name} — ${plan.name}`,
      dueAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    })
    .returning();

  await notification.queueNotification([user.id], {
    title: "Service Order Created",
    description: `Your order for "${service.name}" is ready for payment.`,
    url: `/manage/invoices/${invoice.id}`,
    content: ServiceOrderedUserMail({
      userName: `${user.firstName} ${user.lastName ?? ""}`.trim(),
      serviceName: service.name,
      serviceProvider: service.organization.name,
      orderDate: new Date().toLocaleDateString(),
      orderNumber: order.id,
      amount: formatAmount(plan.amount, plan.currency),
      estimatedCompletion: undefined,
    }),
  });
  await notification.queueNotification([service.organization.id], {
    title: "New Service Order",
    description: `An order was created for "${service.name}".`,
    url: `/manage/organization/orders/${order.id}`,
    content: `A new order was created by ${user.firstName} ${user.lastName ?? ""}. The order ID is ${order.id}.`,
  });

  return c.json({ message: "Order created. Complete the payment to continue.", order, invoice });
});

servicePlans.get("/:serviceId/plans", async (c) => {
  if (!(await findVisibleService(c, c.req.param("serviceId")))) return c.json({ message: "Service not found." }, 404);
  const plans = await database.query.servicePlan.findMany({
    where: { serviceId: c.req.param("serviceId") },
    orderBy: { default: "desc" },
  });
  return c.json(plans);
});

export default servicePlans;
