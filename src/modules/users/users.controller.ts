import type { Request, Response } from "express";
import { getAuthUser } from "../../middlewares/authenticate.js";
import { sendResponse } from "../../utils/send-response.js";
import { getProfile } from "./users.service.js";

export const getMe = async (req: Request, res: Response) => {
  const { id } = getAuthUser(req);

  sendResponse(res, {
    message: "Current user",
    data: await getProfile(id),
  });
};
