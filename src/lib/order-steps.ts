import { formatAmount, formatCount, formatDate } from "#/lib/utils";

type Invoice = { amount: number; currency: string; dueAt?: string | null; id: string; status: string };
type OrderStep = {
  action?: { label: string; tab: "invoices" | "milestones" } | { label: string; url: string };
  text: string;
  title: string;
};

function getBuyerStep(status: string, open: Invoice[], serviceId?: string | null): OrderStep | undefined {
  if (open.length > 1) {
    return {
      action: { label: "View Invoices", tab: "invoices" },
      text: "Pay each one to keep the order moving.",
      title: `${formatCount(open.length, "invoice")} to pay`,
    };
  }
  if (open.length === 1) {
    const [invoice] = open;
    return {
      action: { label: "Pay Invoice", url: `/manage/invoices/${invoice.id}` },
      text: invoice.dueAt ? `Due ${formatDate(invoice.dueAt)}.` : "The seller sent you an invoice.",
      title: `${formatAmount(invoice.amount, invoice.currency)} to pay`,
    };
  }

  switch (status) {
    case "proposed":
      return { text: "Confirm it so the seller can start, or reject it.", title: "This needs your answer" };
    case "pending":
      return { text: "We'll notify you when they do.", title: "Waiting for the seller to accept" };
    case "confirmed":
      return {
        action: { label: "View Milestones", tab: "milestones" },
        text: "The seller shows progress under Milestones.",
        title: "The seller is working on this",
      };
    case "completed":
      return serviceId
        ? {
            action: { label: "Review the Service", url: `/services/${serviceId}#reviews` },
            text: "Tell other buyers how it went.",
            title: "This order is complete",
          }
        : undefined;
    case "rejected":
      return { text: "The seller can send it to you again.", title: "You rejected this order" };
  }
}

function getSellerStep(status: string, invoices: Invoice[], open: Invoice[]): OrderStep | undefined {
  const paid = invoices.some((invoice) => invoice.status === "paid");
  const drafts = invoices.filter((invoice) => invoice.status === "draft").length;

  switch (status) {
    case "draft":
      return { text: "The buyer can then confirm or reject it.", title: "Send this to the buyer when it's ready" };
    case "proposed":
      return { text: "They can confirm or reject it.", title: "Waiting for the buyer's answer" };
    case "rejected":
      return { text: "Message them to agree on the work, then send it again.", title: "The buyer rejected this order" };
    case "pending":
      return {
        text:
          open.length > 0 ? "The buyer has an invoice to pay." : paid ? "The buyer has paid." : "The buyer is waiting.",
        title: "Accept this order to start",
      };
  }
  if (status !== "confirmed" && status !== "completed") return undefined;
  if (open.length > 0) {
    return {
      action: { label: "View Invoices", tab: "invoices" },
      text: "You'll see it under Invoices when they pay.",
      title: `The buyer has ${formatCount(open.length, "invoice")} to pay`,
    };
  }
  if (drafts > 0) {
    return {
      action: { label: "View Invoices", tab: "invoices" },
      text: "The buyer can't pay a draft.",
      title: `${formatCount(drafts, "draft invoice")} to finalize`,
    };
  }
  if (status === "completed") return undefined;
  return {
    action: { label: "View Milestones", tab: "milestones" },
    text: "Update the milestones as you go, then complete the order.",
    title: "This order is in progress",
  };
}

/** Says what has to happen next on an order, for whoever is looking at it. Nothing is left to do when it is empty. */
export function getOrderStep(
  side: "buyer" | "seller",
  order: { serviceId?: string | null; status: string },
  invoices: Invoice[],
) {
  // Cancelling voids the unpaid invoices, so a cancelled order is over.
  if (order.status === "cancelled") return undefined;
  const open = invoices.filter((invoice) => invoice.status === "open");
  return side === "buyer"
    ? getBuyerStep(order.status, open, order.serviceId)
    : getSellerStep(order.status, invoices, open);
}
