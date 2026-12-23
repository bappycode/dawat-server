import type { Request, Response } from "express";
import { getAuthUser } from "../../middlewares/authenticate.js";
import { sendResponse } from "../../utils/send-response.js";
import { getViewer } from "../bookings/get-viewer.js";
import { startCheckout } from "./checkout.service.js";
import { getPayment, listPayments } from "./payments.service.js";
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

export const getPaymentById = async (req: Request, res: Response) => {
  sendResponse(res, { message: "Transaction", data: await getPayment(getViewer(req), String(req.params.id)) });
};

export const getPayments = async (req: Request, res: Response) => {
  const query: ListPaymentsQuery = res.locals.query;
  const { items, meta } = await listPayments(getViewer(req), query);

  sendResponse(res, { message: "Payments", data: items, meta });
};
