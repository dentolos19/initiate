import type { Context } from "hono";

import { database } from "#/lib/database/database.server";
import { HttpError } from "#/lib/http.server";
import { checkMembership } from "#/lib/server/access/organizations";
import { getAuth } from "#/lib/server/auth";

type OrderParties = {
  userId: string | null;
  organizationId: string | null;
};

type OrderUser = {
  id: string;
  type: string;
};

export type OrderAccess = {
  admin: boolean;
  buyer: boolean;
  provider: boolean;
};

export async function resolveOrderAccess(
  order: OrderParties,
  user: OrderUser,
  isMember: (userId: string, organizationId: string) => Promise<boolean>,
): Promise<OrderAccess> {
  return {
    admin: user.type === "admin",
    buyer: order.userId === user.id,
    provider: order.organizationId ? await isMember(user.id, order.organizationId) : false,
  };
}

export async function getOrderAccess(context: Context, orderId: string) {
  const userId = getAuth(context).userId;
  if (!userId) return null;
  const user = await database.query.user.findFirst({
    where: { id: userId },
    columns: { id: true, type: true },
  });
  if (!user) return null;

  const order = await database.query.order.findFirst({
    where: { id: orderId },
    columns: { id: true, userId: true, organizationId: true, status: true },
  });
  if (!order) return null;

  const access = await resolveOrderAccess(order, user, checkMembership);
  if (!access.admin && !access.buyer && !access.provider) return null;
  return { access, order };
}

/** Rejects anyone outside the order, for whom it looks like it does not exist. */
export async function requireOrderAccess(context: Context, orderId: string) {
  if (!getAuth(context).userId) throw new HttpError(401, "Please login.");
  const authorized = await getOrderAccess(context, orderId);
  if (!authorized) throw new HttpError(404, "Order not found.");
  return authorized;
}

/** Also rejects the buyer, who may see the order but not change its details. */
export async function requireOrderManager(context: Context, orderId: string) {
  const authorized = await requireOrderAccess(context, orderId);
  if (!authorized.access.provider && !authorized.access.admin) throw new HttpError(403, "Unauthorized.");
  return authorized;
}

export function canChangeOrderStatus(access: OrderAccess, from: string, to: string) {
  if (access.admin) return true;

  switch (to) {
    case "proposed":
      return access.provider && (from === "draft" || from === "rejected");
    case "confirmed":
      return (access.buyer && from === "proposed") || (access.provider && from === "pending");
    case "rejected":
      return access.buyer && from === "proposed";
    case "completed":
      return access.provider && from === "confirmed";
    case "cancelled":
      return (
        (access.provider && ["draft", "pending", "confirmed", "rejected"].includes(from)) ||
        (access.buyer && ["pending", "confirmed"].includes(from))
      );
    default:
      return false;
  }
}
