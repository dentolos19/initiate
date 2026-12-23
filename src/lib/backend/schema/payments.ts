import { z } from "zod";

export const paymentResultSchema = z.object({
  outcome: z.enum(["approved", "declined"]),
  message: z.string(),
});

export type PaymentResult = z.infer<typeof paymentResultSchema>;
