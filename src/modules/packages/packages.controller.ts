import type { Request, Response } from "express";
import { sendResponse } from "../../utils/send-response.js";
import { getPackageDetails, listPackages } from "./packages.service.js";
import type { ListPackagesQuery } from "./packages.validation.js";

export const getPackages = async (_req: Request, res: Response) => {
  const query: ListPackagesQuery = res.locals.query; // already checked and cleaned by validate()
  const { items, meta } = await listPackages(query);

  sendResponse(res, { message: "Packages", data: items, meta });
};

export const getPackage = async (req: Request, res: Response) => {
  sendResponse(res, {
    message: "Package",
    data: await getPackageDetails(String(req.params.id)),
  });
};
