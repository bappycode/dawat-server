import type { Request, Response } from "express";
import { getAuthUser } from "../../middlewares/authenticate.js";
import { sendResponse } from "../../utils/send-response.js";
import type { AdminCancelBody, CreateBookingBody, DecisionBody, ListBookingsQuery, ProgressBody, ReportIssueBody, ResolveIssueBody } from "./booking.validation.js";
import { adminCancelBooking, cancelBooking, createBooking, decideBooking, getBooking, listBookings, progressBooking, reportIssue, resolveIssue } from "./bookings.service.js";
import { getViewer } from "./get-viewer.js";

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

export const patchAdminCancel = async (req: Request, res: Response) => {
  const { id } = getAuthUser(req);
  const body: AdminCancelBody = res.locals.body;
  sendResponse(res, { message: "Booking cancelled", data: await adminCancelBooking(id, String(req.params.id), body) });
};

export const postIssue = async (req: Request, res: Response) => {
  const { id } = getAuthUser(req);
  const body: ReportIssueBody = res.locals.body;
  sendResponse(res, { message: "Issue reported", data: await reportIssue(id, String(req.params.id), body) });
};

export const patchResolveIssue = async (req: Request, res: Response) => {
  const { id } = getAuthUser(req);
  const body: ResolveIssueBody = res.locals.body;
  sendResponse(res, { message: "Issue resolved", data: await resolveIssue(id, String(req.params.id), body) });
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
