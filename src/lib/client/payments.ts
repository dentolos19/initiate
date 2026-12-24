import { z } from "zod";

import { type OrderInvoice, orderInvoiceSchema } from "#/lib/client/orders";
import type { BackendRequests } from "#/lib/client/request";

const resultSchema = z.object({
  invoice: orderInvoiceSchema,
  message: z.string(),
  outcome: z.enum(["approved", "declined"]),
});

export type PaymentResult = z.infer<typeof resultSchema>;

export default function createPaymentsClient(requests: BackendRequests) {
  return {
    getInvoice: async (invoiceId: string): Promise<OrderInvoice> => {
      const response = await requests.get(`/payments/invoices/${invoiceId}`);
      return orderInvoiceSchema.parse(response);
    },

    payInvoice: async (invoiceId: string, outcome: "approved" | "declined"): Promise<PaymentResult> => {
      const response = await requests.post(`/payments/invoices/${invoiceId}/pay`, { outcome });
      return resultSchema.parse(response);
    },

    refundInvoice: async (invoiceId: string): Promise<PaymentResult> => {
      const response = await requests.post(`/payments/invoices/${invoiceId}/refund`);
      return resultSchema.parse(response);
    },
  };
}
