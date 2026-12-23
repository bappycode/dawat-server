import { type QueryFilter, Types } from "mongoose";
import { AppError } from "../../utils/app-error.js";
import { isObjectId } from "../../utils/object-id.js";
import type { Viewer } from "../bookings/booking.presenter.js";
import { presentPaymentDetails, presentPayments, type TransactionRecord } from "./payment.presenter.js";
import type { ListPaymentsQuery } from "./payments.validation.js";
import { Transaction, type TransactionFields } from "./transaction.model.js";

// A customer sees the payments they made, a manager the payments for their own bookings, an admin all of them
const myPayments = (viewer: Viewer): QueryFilter<TransactionFields> => {
  if (viewer.role === "admin") return {};

  return viewer.role === "customer" ? { customer: new Types.ObjectId(viewer.id) } : { manager: new Types.ObjectId(viewer.id) };
};

// One payment with all its details. A made-up id and a missing one both look the same: not found.
export const getPayment = async (viewer: Viewer, id: string) => {
  const record = isObjectId(id) ? await Transaction.findOne({ _id: id, ...myPayments(viewer) }).lean<TransactionRecord>() : null;

  if (!record) {
    throw new AppError("Transaction not found", 404);
  }

  return presentPaymentDetails(record, viewer);
};

// The viewer's payments, newest first, one page at a time
export const listPayments = async (viewer: Viewer, query: ListPaymentsQuery) => {
  const filter = myPayments(viewer);

  if (query.status !== "all") {
    filter.status = query.status;
  }

  const [records, total] = await Promise.all([
    Transaction.find(filter)
      .sort({ createdAt: -1, _id: -1 }) // _id last, so pages never repeat or skip a payment
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean<TransactionRecord[]>(),
    Transaction.countDocuments(filter),
  ]);

  return {
    items: await presentPayments(records, viewer),
    meta: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) },
  };
};
