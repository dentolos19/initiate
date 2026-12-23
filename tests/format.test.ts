import { describe, expect, test } from "bun:test";

import { getByteRange } from "#/lib/assets.server";
import { formatCard, isValidCard, isValidExpiry } from "#/lib/card";
import { sumByCurrency } from "#/lib/money";
import { formatFunding, formatSums, getOrderTitle, toDateTimeInput, toMinorUnits, toWebUrl } from "#/lib/utils";

describe("amounts", () => {
  test("turns a typed amount into whole cents", () => {
    for (const [amount, cents] of [
      [19.99, 1999],
      [1.1, 110],
      [0.29, 29],
      [1200, 120_000],
    ]) {
      expect(toMinorUnits(amount)).toBe(cents);
    }
  });

  test("keeps currencies apart", () => {
    const sums = sumByCurrency([
      { amount: 1200, currency: "usd" },
      { amount: 5000, currency: "sgd" },
      { amount: 4900, currency: "sgd" },
    ]);
    expect(sums).toEqual([
      { amount: 9900, currency: "sgd" },
      { amount: 1200, currency: "usd" },
    ]);
    expect(formatSums(sums).replaceAll("\u00A0", " ")).toBe("SGD 99 and $12");
    expect(formatSums([]).replaceAll("\u00A0", " ")).toBe("SGD 0");
  });

  test.each([
    ["50000", "$50,000"],
    ["$1,500.50", "$1,500.5"],
    ["Up to 50%", "Up to 50%"],
    ["S$30,000 a year", "S$30,000 a year"],
    ["", "Not stated"],
    [null, "Not stated"],
  ])("writes the funding %p as %p", (funding, text) => {
    expect(formatFunding(funding)).toBe(text);
  });
});

test.each([
  ["example.com/apply", "https://example.com/apply"],
  ["http://example.com", "http://example.com/"],
  ["javascript:alert(1)", undefined],
  ["data:text/html,x", undefined],
  [" ", undefined],
  [null, undefined],
])("links %p to %p", (address, url) => {
  expect(toWebUrl(address)).toBe(url);
});

test("shows a stored deadline in a form without moving it", () => {
  const deadline = "2026-12-31T15:59:00.000Z";
  expect(new Date(toDateTimeInput(deadline)).toISOString()).toBe(deadline);
  expect(toDateTimeInput(null)).toBe("");
});

test("checks a test card before it is used", () => {
  const now = new Date(2026, 11, 23);
  expect(formatCard("4242424242424242")).toBe("4242 4242 4242 4242");
  expect(isValidCard("4242 4242 4242 4242")).toBe(true);
  expect(isValidCard("4242 4242 4242 4243")).toBe(false);
  expect(isValidExpiry("12 / 26", now)).toBe(true);
  expect(isValidExpiry("11 / 26", now)).toBe(false);
  expect(isValidExpiry("13 / 27", now)).toBe(false);
});

test("reads a byte range that lists the keys it did not use", () => {
  expect(getByteRange({ offset: 2, length: 3, suffix: undefined } as R2Range, 10)).toEqual({ length: 3, offset: 2 });
  expect(getByteRange({ offset: 5, suffix: undefined } as R2Range, 10)).toEqual({ length: 5, offset: 5 });
  expect(getByteRange({ suffix: 3 }, 10)).toEqual({ length: 3, offset: 7 });
  expect(getByteRange({ suffix: 30 }, 10)).toEqual({ length: 10, offset: 0 });
});

test("titles an order by its service, then its own name, then what was proposed", () => {
  const description = "Faster address step";
  expect(getOrderTitle({ description, name: "Order", service: { name: "Support Chat" } })).toBe("Support Chat");
  expect(getOrderTitle({ description, name: "Checkout review", service: null })).toBe("Checkout review");
  expect(getOrderTitle({ description, name: "Order" })).toBe(description);
  expect(getOrderTitle({})).toBe("Order");
});
