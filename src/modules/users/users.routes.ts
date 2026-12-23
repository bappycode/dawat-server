import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";
import { validate } from "../../middlewares/validate.js";
import { getCustomerById, getManagerById, getUsers, patchUserRole, patchUserStatus, postManager } from "./admin-users.controller.js";
import { getMe } from "./users.controller.js";
import { addManagerBodySchema, changeUserRoleBodySchema, changeUserStatusBodySchema, listUsersQuerySchema } from "./users.validation.js";

export const usersRoutes = Router();

// Only a signed-in admin gets past these two checks.
// They are added per route: this router sits at /api/v1, so router.use() would catch every unknown address.
const adminOnly = [authenticate, authorize("admin")];

// Any signed-in user can read their own details
usersRoutes.get("/me", authenticate, getMe);

// The admin's lists of managers and customers, and what the admin can change
usersRoutes.get("/users", adminOnly, validate("query", listUsersQuerySchema), getUsers);
usersRoutes.get("/users/managers/:id", adminOnly, getManagerById);
usersRoutes.get("/users/customers/:id", adminOnly, getCustomerById);
usersRoutes.patch("/users/:id/status", adminOnly, validate("body", changeUserStatusBodySchema), patchUserStatus);
usersRoutes.patch("/users/:id/role", adminOnly, validate("body", changeUserRoleBodySchema), patchUserRole);
usersRoutes.post("/users/managers", adminOnly, validate("body", addManagerBodySchema), postManager);
