import { toast } from "sonner";

import { Price } from "#/lib/backend/schema/prices";
import type { Sum } from "#/lib/money";

export { cn } from "cn";

export function getLabel(store: { label: string; value: unknown }[], value: unknown, defaultValue?: string) {
  const item = store.find((item) => item.value === value);
  return item ? item.label : defaultValue;
}

/** Writes a count with its noun, such as "1 like" or "3 likes". */
export function formatCount(count: number, noun: string) {
  return `${count.toLocaleString("en-US")} ${noun}${count === 1 ? "" : "s"}`;
}

export function notifyLoading<T>(message: string, action: Promise<T>) {
  const id = toast.loading(message);
  return action.finally(() => {
    toast.dismiss(id);
  });
}

export function formatAmount(amount: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: amount % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount / 100);
}

/** Writes one sum per currency, such as "SGD 40 and $12". */
export function formatSums(sums: Sum[]) {
  return sums.map((sum) => formatAmount(sum.amount, sum.currency)).join(" and ") || formatAmount(0, "sgd");
}

/** Turns a typed amount into cents. Floating point turns 19.99 into 1998.9999999999998, which the API refuses. */
export function toMinorUnits(amount: number) {
  return Math.round(amount * 100);
}

/** Shortens a plain amount, such as "50000". Anything with words, such as "Up to 50%", stays as written. */
export function formatFunding(funding: string | null | undefined) {
  if (!funding?.trim()) return "Not stated";
  const amount = /^\$?\s*([\d,]+(?:\.\d+)?)$/.exec(funding.trim())?.[1];
  return amount ? `$${Number(amount.replaceAll(",", "")).toLocaleString("en-US")}` : funding;
}

/** Turns a stored address into a link, or nothing when it is not a web address. */
export function toWebUrl(address: string | null | undefined) {
  if (!address?.trim()) return undefined;
  const url = URL.parse(/^[a-z][a-z\d+.-]*:/i.test(address) ? address : `https://${address}`);
  return url?.protocol === "https:" || url?.protocol === "http:" ? url.href : undefined;
}

/**
 * What an order is called. An order made from a proposal has no service, and older ones kept the column's default name,
 * with the proposal's title in the description.
 */
export function getOrderTitle(order: {
  description?: string | null;
  name?: string | null;
  service?: { name: string } | null;
}) {
  if (order.service?.name) return order.service.name;
  if ((!order.name || order.name === "Order") && order.description) return order.description;
  return order.name || "Order";
}

export function formatPrice(price: Price) {
  const { currency, type } = price;

  switch (type) {
    case "one_time":
      return `${formatAmount(price.unit_amount, currency)}`;

    case "recurring": {
      const interval = price.recurring.interval;
      const count = price.recurring.interval_count ?? 1;
      const shortInterval = count === 1 ? interval : `${count}${interval[0]}`;
      return `${formatAmount(price.unit_amount, currency)}/${shortInterval}`;
    }

    case "tiered": {
      const mode = price.tiers_mode === "volume" ? "vol" : "grad";
      return `From ${formatAmount(price.tiers[0].unit_amount, currency)} (${mode})`;
    }

    default:
      return "Unknown Price";
  }
}

export function formatPriceModel(price: Price) {
  const { type } = price;

  switch (type) {
    case "one_time":
      return "One-Time Payment";

    case "recurring":
      return "Recurring Payment";

    case "tiered":
      return "Tiered Pricing";

    default:
      return "Unknown Model";
  }
}

export function formatDate(date: Date | string | number) {
  if (typeof date === "string") {
    date = new Date(date);
  } else if (typeof date === "number") {
    date = new Date(date * 1000);
  }

  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function formatDateTime(date: Date | string | number) {
  if (typeof date === "string") {
    date = new Date(date);
  } else if (typeof date === "number") {
    date = new Date(date * 1000);
  }

  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Writes a moment for a `datetime-local` field, which has no time zone and shows the time where the person is. */
export function toDateTimeInput(date: string | null | undefined) {
  if (!date) return "";
  const moment = new Date(date);
  return new Date(moment.getTime() - moment.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
