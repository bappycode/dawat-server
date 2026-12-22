import { z } from "zod";
import { emptyToUndefined } from "../../utils/empty-to-undefined.js";
import { optionalWholeNumber } from "../../utils/optional-whole-number.js";

// GET /users?role=manager&status=active&search=rahim&page=2
export const listUsersQuerySchema = z.object({
  role: z.enum(["all", "customer", "manager"], { error: "role must be all, customer or manager" }).default("all"),
  status: z.enum(["all", "active", "suspended"], { error: "status must be all, active or suspended" }).default("all"),
  search: z.preprocess(emptyToUndefined, z.string().trim().max(100, "search must be 100 characters or less").optional()),
  page: optionalWholeNumber("page", 1).transform((page) => page ?? 1),
  limit: optionalWholeNumber("limit", 1, 50).transform((limit) => limit ?? 10),
});

// PATCH /users/:id/status
export const changeUserStatusBodySchema = z.object({
  status: z.enum(["active", "suspended"], { error: "status must be active or suspended" }),
});

// PATCH /users/:id/role. A customer can become a manager or an admin.
export const changeUserRoleBodySchema = z.object({
  role: z.enum(["manager", "admin"], { error: "role must be manager or admin" }),
});

// POST /users/managers. Better Auth stores emails in lowercase, so we compare in lowercase too.
export const addManagerBodySchema = z.object({
  email: z.string({ error: "email is required" }).trim().toLowerCase().pipe(z.email("Enter a valid email address")),
});

export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type ChangeUserStatusBody = z.infer<typeof changeUserStatusBodySchema>;
export type ChangeUserRoleBody = z.infer<typeof changeUserRoleBodySchema>;
export type AddManagerBody = z.infer<typeof addManagerBodySchema>;
