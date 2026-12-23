import { and, eq, isNull } from "drizzle-orm";

import { organization as organizationTable } from "#/lib/database/schema.js";
import { database } from "#/lib/server/integrations/database.js";

export function createPaymentReference(
  prefix: "account" | "charge" | "customer" | "invoice" | "intent" | "price" | "product" | "refund" | "transaction",
) {
  const identifiers = {
    account: "acct",
    charge: "ch",
    customer: "cus",
    intent: "pi",
    invoice: "in",
    price: "price",
    product: "prod",
    refund: "re",
    transaction: "txn",
  } as const;
  return `${identifiers[prefix]}_${crypto.randomUUID().replaceAll("-", "").slice(0, 16)}`;
}

export async function ensurePaymentAccount(organizationId: string, paymentAccountId?: string | null) {
  if (paymentAccountId) return paymentAccountId;

  const id = createPaymentReference("account");
  const [updated] = await database
    .update(organizationTable)
    .set({ paymentAccountId: id })
    .where(and(eq(organizationTable.id, organizationId), isNull(organizationTable.paymentAccountId)))
    .returning({ id: organizationTable.id });
  if (updated) return id;

  // Another request created the account first.
  const organization = await database.query.organization.findFirst({
    where: { id: organizationId },
    columns: { paymentAccountId: true },
  });
  return organization?.paymentAccountId ?? id;
}
