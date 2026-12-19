import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import { getPackage, getPackages } from "./packages.controller.js";
import { listPackagesQuerySchema } from "./packages.validation.js";

export const packagesRoutes = Router();

// Public: anyone can browse the packages and open one
packagesRoutes.get("/", validate("query", listPackagesQuerySchema), getPackages);
packagesRoutes.get("/:id", getPackage);
