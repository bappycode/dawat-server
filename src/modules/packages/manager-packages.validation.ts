import { z } from "zod";
import { emptyToUndefined } from "../../utils/empty-to-undefined.js";
import { imageUrlSchema } from "../../utils/image-url.js";
import { menuItemCategories } from "./package.model.js";

// Required text with a length range
const requiredText = (label: string, min: number, max: number) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be ${max} characters or less`);

// Optional text: an empty box counts as "not given"
const optionalText = (label: string, max: number) =>
  z.preprocess(emptyToUndefined, z.string().trim().max(max, `${label} must be ${max} characters or less`).optional());

// A whole number inside a range. It must arrive as a JSON number (not text).
const wholeNumber = (label: string, min: number, max: number) =>
  z
    .number({ error: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(min, `${label} must be ${min} or more`)
    .max(max, `${label} must be ${max.toLocaleString("en-US")} or less`);

// One dish inside a package. Menu items have no id and no page of their own.
const menuItemSchema = z.object({
  name: requiredText("Menu item name", 2, 100),
  description: optionalText("Menu item description", 300),
  category: z.enum(menuItemCategories, {
    error: `Menu item category must be one of: ${menuItemCategories.join(", ")}`,
  }),
  image: z.preprocess(emptyToUndefined, imageUrlSchema.optional()),
});

// The whole package form. Edit sends all of it again (the new version replaces the old one).
// Anything not listed here (manager, isFeatured, deletedAt ...) is dropped by zod, never saved.
const packageFields = {
  name: requiredText("Name", 3, 100),
  shortDescription: requiredText("Short description", 10, 200),
  description: requiredText("Description", 20, 5000),
  categoryId: z
    .string({ error: "Category is required" })
    .trim()
    .regex(/^[0-9a-f]{24}$/i, "Choose a category"),
  images: z
    .array(imageUrlSchema, { error: "Photos must be a list of links" })
    .max(6, "You can add up to 6 photos")
    .default([]), // the first one is the cover
  pricePerPerson: wholeNumber("Price per person", 1, 1_000_000),
  minGuests: wholeNumber("Minimum guests", 1, 10_000),
  menuItems: z
    .array(menuItemSchema, { error: "Menu items must be a list" })
    .min(1, "Add at least one menu item")
    .max(50, "A package can have up to 50 menu items"),
  additionalInfo: optionalText("Additional info", 2000),
};

// PATCH /packages/:id. It has no status: publishing and unpublishing have their own endpoint.
export const updatePackageBodySchema = z.object(packageFields);

// POST /packages. A new package is saved as a draft unless the manager chooses to publish it.
// A manager can never create a hidden_by_admin package, only an admin sets that.
export const createPackageBodySchema = z.object({
  ...packageFields,
  status: z
    .enum(["published", "unpublished"], { error: "status must be published or unpublished" })
    .default("unpublished"),
});

// PATCH /packages/:id/status. The only two choices a manager has.
export const changeStatusBodySchema = z.object({
  // A manager publishes or unpublishes, an admin hides or restores. The controller checks who may send what.
  status: z.enum(["published", "unpublished", "hidden_by_admin"], { error: "status must be published, unpublished or hidden_by_admin" }),
});

export type ChangeStatusBody = z.infer<typeof changeStatusBodySchema>;
export type UpdatePackageBody = z.infer<typeof updatePackageBodySchema>;
export type CreatePackageBody = z.infer<typeof createPackageBodySchema>;
