import type { Request, Response } from "express";
import { sendResponse } from "../../utils/send-response.js";
import { listCategories } from "./categories.service.js";

export const getCategories = async (_req: Request, res: Response) => {
  sendResponse(res, {
    message: "Categories",
    data: await listCategories(),
  });
};
