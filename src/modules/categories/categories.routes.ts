import { Router } from "express";
import { getCategories } from "./categories.controller.js";

export const categoriesRoutes = Router();

// Public: anyone can see the categories
categoriesRoutes.get("/", getCategories);
