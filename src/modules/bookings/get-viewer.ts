import type { Request } from "express";
import { getAuthUser } from "../../middlewares/authenticate.js";
import { AppError } from "../../utils/app-error.js";
import type { Viewer } from "./booking.presenter.js";

// Who is asking for bookings or payments. The routes decide which roles get in,
// this only makes sure there is a role (the lists are filtered by it).
export const getViewer = (req: Request): Viewer => {
  const { id, role } = getAuthUser(req);

  if (!role) {
    throw new AppError("You do not have permission to do this", 403);
  }
  return { id, role };
};
