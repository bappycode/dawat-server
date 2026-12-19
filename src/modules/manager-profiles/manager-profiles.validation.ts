import { z } from "zod";
import { emptyToUndefined } from "../../utils/empty-to-undefined.js";
import { imageUrlSchema } from "../../utils/image-url.js";

// What PATCH /manager-profile accepts. It is the whole form, every time.
// Anything else in the body (for example "user") is dropped by zod, never saved.
export const saveProfileBodySchema = z.object({
  businessName: z
    .string({ error: "Business name is required" })
    .trim()
    .min(2, "Business name must be at least 2 characters")
    .max(100, "Business name must be 100 characters or less"),
  description: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(1000, "Description must be 1000 characters or less").optional(),
  ),
  phone: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .regex(/^\+?[\d\s-]{7,20}$/, "Phone must be 7 to 20 characters: digits, spaces, + or -")
      .optional(),
  ),
  address: z.preprocess(emptyToUndefined, z.string().trim().max(200, "Address must be 200 characters or less").optional()),
  image: z.preprocess(emptyToUndefined, imageUrlSchema.optional()),
});

export type SaveProfileBody = z.infer<typeof saveProfileBodySchema>;
