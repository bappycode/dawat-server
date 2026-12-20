import { z } from "zod";
import { emptyToUndefined } from "../../utils/empty-to-undefined.js";
import { optionalWholeNumber } from "../../utils/optional-whole-number.js";

// POST /reviews
export const createReviewBodySchema = z.object({
  bookingId: z.string({ error: "bookingId is required" }).min(1, "bookingId is required"),
  rating: z
    .number({ error: "Choose a rating from 1 to 5" })
    .int("Choose a rating from 1 to 5")
    .min(1, "Choose a rating from 1 to 5")
    .max(5, "Choose a rating from 1 to 5"),
  comment: z.preprocess(emptyToUndefined, z.string().trim().max(500, "The comment must be 500 characters or less").optional()),
});

// GET /packages/:id/reviews?page=2
export const listReviewsQuerySchema = z.object({
  page: optionalWholeNumber("page", 1).transform((page) => page ?? 1),
  limit: optionalWholeNumber("limit", 1, 50).transform((limit) => limit ?? 5),
});

export type CreateReviewBody = z.infer<typeof createReviewBodySchema>;
export type ListReviewsQuery = z.infer<typeof listReviewsQuerySchema>;
