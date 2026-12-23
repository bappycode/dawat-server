import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";
import { validate } from "../../middlewares/validate.js";
import {
  getMyPackageById,
  getManagedPackages,
  patchPackage,
  patchPackageStatus,
  postPackage,
  removePackage,
} from "./manager-packages.controller.js";
import {
  changeStatusBodySchema,
  createPackageBodySchema,
  updatePackageBodySchema,
} from "./manager-packages.validation.js";
import { getPackageReviews } from "../reviews/reviews.controller.js";
import { listReviewsQuerySchema } from "../reviews/reviews.validation.js";
import { getPackage, getPackages } from "./packages.controller.js";
import { listMyPackagesQuerySchema, listPackagesQuerySchema } from "./packages.validation.js";

export const packagesRoutes = Router();

// Only a signed-in catering manager gets past these two checks
const managerOnly = [authenticate, authorize("manager")];
// An admin may also list, open, edit, hide or restore any package
const managerOrAdmin = [authenticate, authorize("manager", "admin")];

// Public: anyone can browse the packages and open one
packagesRoutes.get("/", validate("query", listPackagesQuerySchema), getPackages);

// A manager's own packages. These come BEFORE "/:id" so "manage" can never be read as an id.
packagesRoutes.get("/manage/list", managerOrAdmin, validate("query", listMyPackagesQuerySchema), getManagedPackages);
packagesRoutes.get("/manage/:id", managerOrAdmin, getMyPackageById);

packagesRoutes.get("/:id", getPackage);
packagesRoutes.get("/:id/reviews", validate("query", listReviewsQuerySchema), getPackageReviews);

// Managers create and edit their own packages
packagesRoutes.post("/", managerOnly, validate("body", createPackageBodySchema), postPackage);
packagesRoutes.patch("/:id", managerOrAdmin, validate("body", updatePackageBodySchema), patchPackage);
packagesRoutes.patch("/:id/status", managerOrAdmin, validate("body", changeStatusBodySchema), patchPackageStatus);
packagesRoutes.delete("/:id", managerOnly, removePackage);
