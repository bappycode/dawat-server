import type { Request, Response } from "express";
import { getAuthUser } from "../../middlewares/authenticate.js";
import { sendResponse } from "../../utils/send-response.js";
import {
  changeMyPackageStatus,
  createPackage,
  deleteMyPackage,
  getMyPackage,
  listMyPackages,
  updatePackage,
} from "./manager-packages.service.js";
import type { ChangeStatusBody, CreatePackageBody, UpdatePackageBody } from "./manager-packages.validation.js";
import type { ListMyPackagesQuery } from "./packages.validation.js";

export const getMyPackages = async (req: Request, res: Response) => {
  const { id } = getAuthUser(req);
  const query: ListMyPackagesQuery = res.locals.query; // already checked and cleaned by validate()
  const { items, meta } = await listMyPackages(id, query);

  sendResponse(res, { message: "Your packages", data: items, meta });
};

export const getMyPackageById = async (req: Request, res: Response) => {
  const { id } = getAuthUser(req);

  sendResponse(res, { message: "Package", data: await getMyPackage(id, String(req.params.id)) });
};

export const postPackage = async (req: Request, res: Response) => {
  const { id } = getAuthUser(req);
  const body: CreatePackageBody = res.locals.body;

  sendResponse(res, { statusCode: 201, message: "Package created", data: await createPackage(id, body) });
};

export const patchPackage = async (req: Request, res: Response) => {
  const { id } = getAuthUser(req);
  const body: UpdatePackageBody = res.locals.body;

  sendResponse(res, { message: "Package updated", data: await updatePackage(id, String(req.params.id), body) });
};

export const patchPackageStatus = async (req: Request, res: Response) => {
  const { id } = getAuthUser(req);
  const body: ChangeStatusBody = res.locals.body;

  sendResponse(res, {
    message: body.status === "published" ? "Package published" : "Package unpublished",
    data: await changeMyPackageStatus(id, String(req.params.id), body.status),
  });
};

export const removePackage = async (req: Request, res: Response) => {
  const { id } = getAuthUser(req);
  await deleteMyPackage(id, String(req.params.id));

  sendResponse(res, { message: "Package deleted" });
};
