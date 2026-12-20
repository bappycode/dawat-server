import type { Request, Response } from "express";
import { getAuthUser } from "../../middlewares/authenticate.js";
import { AppError } from "../../utils/app-error.js";
import { sendResponse } from "../../utils/send-response.js";
import type { Viewer } from "../bookings/booking.presenter.js";
import { startCheckout } from "./checkout.service.js";
import { listPayments } from "./payments.service.js";
import type { CheckoutBody, ConfirmBody, ListPaymentsQuery } from "./payments.validation.js";
import { confirmPayment } from "./settle.service.js";

export const postCheckout = async (req: Request, res: Response) => {
  const { id, email } = getAuthUser(req);
  const body: CheckoutBody = res.locals.body; // already checked and cleaned by validate()

  sendResponse(res, { statusCode: 201, message: "Checkout started", data: await startCheckout(id, email, body.bookingId) });
};

export const postConfirm = async (req: Request, res: Response) => {
  const { id } = getAuthUser(req);
  const body: ConfirmBody = res.locals.body;

  sendResponse(res, { message: "Payment checked", data: await confirmPayment(id, body.sessionId) });
};

// Who is asking. The route only lets customers and managers in, so any other role is a mistake.
const getViewer = (req: Request): Viewer => {
  const { id, role } = getAuthUser(req);

  if (role !== "customer" && role !== "manager") {
    throw new AppError("You do not have permission to do this", 403);
  }
  return { id, role };
};

export const getPayments = async (req: Request, res: Response) => {
  const query: ListPaymentsQuery = res.locals.query;
  const { items, meta } = await listPayments(getViewer(req), query);

  sendResponse(res, { message: "Payments", data: items, meta });
};
