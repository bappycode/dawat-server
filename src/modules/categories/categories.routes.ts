import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";
import { validate } from "../../middlewares/validate.js";
import { getAllCategories, getCategories, patchCategory, postCategory, removeCategory } from "./categories.controller.js";
import { createCategoryBodySchema, updateCategoryBodySchema } from "./categories.validation.js";

export const categoriesRoutes = Router();

const adminOnly = [authenticate, authorize("admin")];

// Public: anyone can see the categories that are switched on
categoriesRoutes.get("/", getCategories);

// Only the admin sees the switched-off ones and can change them
categoriesRoutes.get("/manage", adminOnly, getAllCategories);
categoriesRoutes.post("/", adminOnly, validate("body", createCategoryBodySchema), postCategory);
categoriesRoutes.patch("/:id", adminOnly, validate("body", updateCategoryBodySchema), patchCategory);
categoriesRoutes.delete("/:id", adminOnly, removeCategory);
