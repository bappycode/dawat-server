import { z } from "zod";
import { imageUrlSchema } from "../../utils/image-url.js";

const name = z
  .string({ error: "Name is required" })
  .trim()
  .min(2, "Name must be at least 2 characters")
  .max(60, "Name must be 60 characters or less")
  // the slug is made from the English letters and numbers, so there must be at least one
  .regex(/[a-z0-9]/i, "Name must contain English letters or numbers");

// An empty text means "remove the description / the photo"
const description = z.string().trim().max(300, "Description must be 300 characters or less");
const image = z.union([z.literal(""), imageUrlSchema], { error: "Photo must be an https link from an allowed image host" });
const isActive = z.boolean({ error: "isActive must be true or false" });

// POST /categories
export const createCategoryBodySchema = z.object({
  name,
  description: description.optional(),
  image: image.optional(),
  isActive: isActive.default(true),
});

// PATCH /categories/:id (send only what changes)
export const updateCategoryBodySchema = z.object({
  name: name.optional(),
  description: description.optional(),
  image: image.optional(),
  isActive: isActive.optional(),
});

export type CreateCategoryBody = z.infer<typeof createCategoryBodySchema>;
export type UpdateCategoryBody = z.infer<typeof updateCategoryBodySchema>;
