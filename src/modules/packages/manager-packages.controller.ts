import type { Request, Response } from "express";
import { getAuthUser } from "../../middlewares/authenticate.js";
import { AppError } from "../../utils/app-error.js";
import { sendResponse } from "../../utils/send-response.js";
import { getPackageOwner, listAllPackages, setPackageHidden } from "./admin-packages.service.js";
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

// A manager gets their own packages, an admin gets everyone's
export const getManagedPackages = async (req: Request, res: Response) => {
  const { id, role } = getAuthUser(req);
  const query: ListMyPackagesQuery = res.locals.query; // already checked and cleaned by validate()
  const { items, meta } = role === "admin" ? await listAllPackages(query) : await listMyPackages(id, query);

  sendResponse(res, { message: role === "admin" ? "All packages" : "Your packages", data: items, meta });
};

export const getMyPackageById = async (req: Request, res: Response) => {
  const user = getAuthUser(req);
  const item = await getMyPackage(user, String(req.params.id));

  sendResponse(res, { message: "Package", data: user.role === "admin" ? { ...item, ...(await getPackageOwner(item.id)) } : item });
};

export const postPackage = async (req: Request, res: Response) => {
  const { id } = getAuthUser(req);
  const body: CreatePackageBody = res.locals.body;

  sendResponse(res, { statusCode: 201, message: "Package created", data: await createPackage(id, body) });
};

export const patchPackage = async (req: Request, res: Response) => {
  const body: UpdatePackageBody = res.locals.body;

  sendResponse(res, { message: "Package updated", data: await updatePackage(getAuthUser(req), String(req.params.id), body) });
};

// Sent the wrong status for your role: the same kind of reply as a validation error
const wrongStatus = (message: string) => new AppError("Validation failed", 400, [{ field: "status", message }]);

export const patchPackageStatus = async (req: Request, res: Response) => {
  const { id, role } = getAuthUser(req);
  const { status }: ChangeStatusBody = res.locals.body;
  const packageId = String(req.params.id);

  if (role === "admin") {
    if (status === "published") throw wrongStatus("An admin can only hide (hidden_by_admin) or restore (unpublished)");
    const hide = status === "hidden_by_admin";

    sendResponse(res, { message: hide ? "Package hidden" : "Package restored", data: await setPackageHidden(packageId, hide) });
    return;
  }

  if (status === "hidden_by_admin") throw wrongStatus("status must be published or unpublished");

  sendResponse(res, {
    message: status === "published" ? "Package published" : "Package unpublished",
    data: await changeMyPackageStatus(id, packageId, status),
  });
};

export const removePackage = async (req: Request, res: Response) => {
  const { id } = getAuthUser(req);
  await deleteMyPackage(id, String(req.params.id));

  sendResponse(res, { message: "Package deleted" });
};
