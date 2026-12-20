import type { Request, Response } from "express";
import { getAuthUser } from "../../middlewares/authenticate.js";
import { AppError } from "../../utils/app-error.js";
import { sendResponse } from "../../utils/send-response.js";
import type { Viewer } from "./booking.presenter.js";
import type { CreateBookingBody, DecisionBody, ListBookingsQuery, ProgressBody } from "./booking.validation.js";
import { cancelBooking, createBooking, decideBooking, getBooking, listBookings, progressBooking } from "./bookings.service.js";

// Who is asking. The routes only let customers and managers in, so any other role is a mistake.
const getViewer = (req: Request): Viewer => {
  const { id, role } = getAuthUser(req);

  if (role !== "customer" && role !== "manager") {
    throw new AppError("You do not have permission to do this", 403);
  }
  return { id, role };
};

export const postBooking = async (req: Request, res: Response) => {
  const { id } = getAuthUser(req);
  const body: CreateBookingBody = res.locals.body; // already checked and cleaned by validate()

  sendResponse(res, { statusCode: 201, message: "Booking created", data: await createBooking(id, body) });
};

export const getBookings = async (req: Request, res: Response) => {
  const query: ListBookingsQuery = res.locals.query;
  const { items, meta } = await listBookings(getViewer(req), query);

  sendResponse(res, { message: "Bookings", data: items, meta });
};

export const getBookingById = async (req: Request, res: Response) => {
  sendResponse(res, { message: "Booking", data: await getBooking(getViewer(req), String(req.params.id)) });
};

export const patchCancel = async (req: Request, res: Response) => {
  const { id } = getAuthUser(req);

  sendResponse(res, { message: "Booking cancelled", data: await cancelBooking(id, String(req.params.id)) });
};

export const patchDecision = async (req: Request, res: Response) => {
  const { id } = getAuthUser(req);
  const body: DecisionBody = res.locals.body;

  sendResponse(res, {
    message: body.action === "accept" ? "Booking accepted" : "Booking rejected",
    data: await decideBooking(id, String(req.params.id), body),
  });
};

export const patchProgress = async (req: Request, res: Response) => {
  const { id } = getAuthUser(req);
  const body: ProgressBody = res.locals.body;

  sendResponse(res, { message: "Booking updated", data: await progressBooking(id, String(req.params.id), body) });
};
