import type { Request, Response } from "express";
import { getAuthUser } from "../../middlewares/authenticate.js";
import { sendResponse } from "../../utils/send-response.js";
import { changeUserRole, changeUserStatus, getCustomer, getManager, listUsers, makeManager } from "./admin-users.service.js";
import type { AddManagerBody, ChangeUserRoleBody, ChangeUserStatusBody, ListUsersQuery } from "./users.validation.js";

export const getUsers = async (_req: Request, res: Response) => {
  const query: ListUsersQuery = res.locals.query; // already checked and cleaned by validate()
  const { items, meta } = await listUsers(query);

  sendResponse(res, { message: "Users", data: items, meta });
};

export const getCustomerById = async (req: Request, res: Response) => {
  sendResponse(res, { message: "Customer", data: await getCustomer(String(req.params.id)) });
};

export const getManagerById = async (req: Request, res: Response) => {
  sendResponse(res, { message: "Manager", data: await getManager(String(req.params.id)) });
};

export const patchUserStatus = async (req: Request, res: Response) => {
  const { id: adminId } = getAuthUser(req);
  const body: ChangeUserStatusBody = res.locals.body;

  sendResponse(res, {
    message: body.status === "suspended" ? "Account suspended" : "Account activated",
    data: await changeUserStatus(adminId, String(req.params.id), body.status),
  });
};

export const patchUserRole = async (req: Request, res: Response) => {
  const { id: adminId } = getAuthUser(req);
  const body: ChangeUserRoleBody = res.locals.body;
  sendResponse(res, {
    message: body.role === "admin" ? "Made an admin" : "Made a catering manager",
    data: await changeUserRole(adminId, String(req.params.id), body.role),
  });
};

export const postManager = async (_req: Request, res: Response) => {
  const body: AddManagerBody = res.locals.body;

  sendResponse(res, { statusCode: 201, message: "Manager added", data: await makeManager(body.email) });
};
