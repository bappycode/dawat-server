import type { Request, Response } from "express";
import { sendResponse } from "../../utils/send-response.js";
import { createCategory, deleteCategory, listAllCategories, updateCategory } from "./admin-categories.service.js";
import { listCategories } from "./categories.service.js";
import type { CreateCategoryBody, UpdateCategoryBody } from "./categories.validation.js";

export const getCategories = async (_req: Request, res: Response) => {
  sendResponse(res, {
    message: "Categories",
    data: await listCategories(),
  });
};

export const getAllCategories = async (_req: Request, res: Response) => {
  sendResponse(res, { message: "All categories", data: await listAllCategories() });
};

export const postCategory = async (_req: Request, res: Response) => {
  const body: CreateCategoryBody = res.locals.body; // already checked and cleaned by validate()

  sendResponse(res, { statusCode: 201, message: "Category created", data: await createCategory(body) });
};

export const patchCategory = async (req: Request, res: Response) => {
  const body: UpdateCategoryBody = res.locals.body;

  sendResponse(res, { message: "Category updated", data: await updateCategory(String(req.params.id), body) });
};

export const removeCategory = async (req: Request, res: Response) => {
  await deleteCategory(String(req.params.id));

  sendResponse(res, { message: "Category deleted" });
};
