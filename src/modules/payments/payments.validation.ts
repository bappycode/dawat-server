import { z } from "zod";
import { optionalWholeNumber } from "../../utils/optional-whole-number.js";
import { transactionStatuses } from "./transaction.model.js";

// POST /payments/checkout: the customer says which booking to pay. Nothing about money is accepted.
export const checkoutBodySchema = z.object({
  bookingId: z.string({ error: "bookingId is required" }).min(1, "bookingId is required"),
});

// POST /payments/confirm: the Stripe session the customer just came back from
export const confirmBodySchema = z.object({
  sessionId: z.string({ error: "sessionId is required" }).startsWith("cs_", "That is not a Stripe session id"),
});

// GET /payments?status=paid&page=2
export const listPaymentsQuerySchema = z.object({
  status: z
    .enum(["all", ...transactionStatuses], { error: `status must be all or one of: ${transactionStatuses.join(", ")}` })
    .default("all"),
  page: optionalWholeNumber("page", 1).transform((page) => page ?? 1),
  limit: optionalWholeNumber("limit", 1, 50).transform((limit) => limit ?? 10),
});

export type CheckoutBody = z.infer<typeof checkoutBodySchema>;
export type ConfirmBody = z.infer<typeof confirmBodySchema>;
export type ListPaymentsQuery = z.infer<typeof listPaymentsQuerySchema>;
