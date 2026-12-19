import { z } from "zod";

// A whole number from the URL (it arrives as text). An empty value counts as "not given".
const optionalWholeNumber = (label: string, min: number, max?: number) => {
  const number = z.coerce
    .number({ error: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(min, `${label} must be ${min} or more`);
  const limited = max === undefined ? number : number.max(max, `${label} must be ${max} or less`);

  return z.preprocess((value) => (value === "" ? undefined : value), limited.optional());
};

// What GET /packages accepts: /packages?q=biryani&category=wedding&minPrice=500&sort=price_asc&page=2
export const listPackagesQuerySchema = z
  .object({
    q: z.string().trim().max(100, "Search text must be 100 characters or less").optional(),
    category: z.string().trim().toLowerCase().max(60).optional(), // a category slug
    minPrice: optionalWholeNumber("minPrice", 0),
    maxPrice: optionalWholeNumber("maxPrice", 0),
    sort: z
      .enum(["newest", "price_asc", "price_desc"], { error: "sort must be newest, price_asc or price_desc" })
      .default("newest"),
    page: optionalWholeNumber("page", 1).transform((page) => page ?? 1),
    limit: optionalWholeNumber("limit", 1, 24).transform((limit) => limit ?? 9),
  })
  .refine((query) => query.minPrice === undefined || query.maxPrice === undefined || query.minPrice <= query.maxPrice, {
    message: "minPrice cannot be greater than maxPrice",
    path: ["minPrice"],
  });

export type ListPackagesQuery = z.infer<typeof listPackagesQuerySchema>;

// What GET /packages/manage/list accepts: ?status=published&q=biryani&page=2
export const listMyPackagesQuerySchema = z.object({
  status: z
    .enum(["all", "published", "unpublished", "hidden_by_admin"], {
      error: "status must be all, published, unpublished or hidden_by_admin",
    })
    .default("all"),
  q: z.string().trim().max(100, "Search text must be 100 characters or less").optional(),
  page: optionalWholeNumber("page", 1).transform((page) => page ?? 1),
  limit: optionalWholeNumber("limit", 1, 50).transform((limit) => limit ?? 10),
});

export type ListMyPackagesQuery = z.infer<typeof listMyPackagesQuerySchema>;
