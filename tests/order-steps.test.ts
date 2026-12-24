import { describe, expect, test } from "bun:test";

import { getOrderStep } from "#/lib/order-steps";

const invoice = (status: string, id = "inv") => ({ amount: 4900, currency: "sgd", id, status });
const step = (side: "buyer" | "seller", status: string, invoices: ReturnType<typeof invoice>[] = []) =>
  getOrderStep(side, { serviceId: "service", status }, invoices);

describe("the next step on an order", () => {
  test("sends a buyer to the invoice they owe before anything else", () => {
    for (const status of ["pending", "confirmed", "completed"]) {
      expect(step("buyer", status, [invoice("paid", "old"), invoice("open")])?.action).toEqual({
        label: "Pay Invoice",
        url: "/manage/invoices/inv",
      });
    }
    expect(step("buyer", "confirmed", [invoice("open"), invoice("open", "b")])?.title).toBe("2 invoices to pay");
  });

  test("asks for a payment only when an invoice is open", () => {
    for (const status of ["draft", "paid", "refunded", "void"]) {
      expect(step("buyer", "pending", [invoice(status)])?.title).toBe("Waiting for the seller to accept");
    }
  });

  test("offers a review once the work is done, if there is a service to review", () => {
    expect(step("buyer", "completed")?.action).toEqual({
      label: "Review the Service",
      url: "/services/service#reviews",
    });
    expect(getOrderStep("buyer", { serviceId: null, status: "completed" }, [])).toBeUndefined();
  });

  test("tells a seller whether a new order is fully paid", () => {
    expect(step("seller", "pending", [invoice("paid"), invoice("open")])?.text).toBe(
      "The buyer has an invoice to pay.",
    );
    expect(step("seller", "pending", [invoice("paid")])?.text).toBe("The buyer has paid.");
    expect(step("seller", "confirmed", [invoice("draft")])?.title).toBe("1 draft invoice to finalize");
  });

  test("has nothing to add once an order is cancelled", () => {
    expect(step("buyer", "cancelled", [invoice("open")])).toBeUndefined();
    expect(step("seller", "cancelled")).toBeUndefined();
  });
});
