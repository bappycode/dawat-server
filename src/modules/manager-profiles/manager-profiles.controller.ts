import type { Request, Response } from "express";
import { getAuthUser } from "../../middlewares/authenticate.js";
import { sendResponse } from "../../utils/send-response.js";
import { getMyProfile, saveMyProfile } from "./manager-profiles.service.js";
import type { SaveProfileBody } from "./manager-profiles.validation.js";

export const getProfile = async (req: Request, res: Response) => {
  const { id } = getAuthUser(req);

  sendResponse(res, { message: "Business profile", data: await getMyProfile(id) });
};

export const saveProfile = async (req: Request, res: Response) => {
  const { id } = getAuthUser(req);
  const body: SaveProfileBody = res.locals.body; // already checked and cleaned by validate()

  sendResponse(res, { message: "Business profile saved", data: await saveMyProfile(id, body) });
};
