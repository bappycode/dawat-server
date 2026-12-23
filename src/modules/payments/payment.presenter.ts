import type { Types } from "mongoose";
import { Booking } from "../bookings/booking.model.js";
import { User } from "../users/user.model.js";
import { type BookingRecord, loadPeople, type Viewer } from "../bookings/booking.presenter.js";
import type { TransactionFields } from "./transaction.model.js";

// A transaction as read from the database (.lean())
export type TransactionRecord = TransactionFields & { _id: Types.ObjectId };

// One row of the payments history. A customer also sees the business, a manager the customer, an admin both.
export const presentPayments = async (records: TransactionRecord[], viewer: Viewer) => {
  // The package name and event details live on the booking, so we read the bookings of this page in one go
  const bookings = await Booking.find({ _id: { $in: records.map((record) => record.booking) } })
    .select("packageSnapshot.name eventDate guestCount customer manager")
    .lean<BookingRecord[]>();
  const bookingById = new Map(bookings.map((booking) => [String(booking._id), booking]));
  const people = await loadPeople(bookings, viewer);

  return records.map((record) => {
    const booking = bookingById.get(String(record.booking));

    return {
      id: String(record._id),
      transactionId: record.transactionId,
      bookingId: String(record.booking),
      packageName: booking?.packageSnapshot.name ?? "Booking",
      eventDate: booking?.eventDate ?? null,
      guestCount: booking?.guestCount ?? null,
      amount: record.amount,
      currency: record.currency,
      method: record.method ?? null,
      status: record.status,
      paidAt: record.paidAt ?? null,
      createdAt: record.createdAt,
      ...(viewer.role !== "customer" && { customerName: people.customerNames.get(String(record.customer)) ?? "Customer" }),
      ...(viewer.role !== "manager" && { businessName: people.businesses.get(String(record.manager))?.name ?? "Caterer" }),
    };
  });
};

// Everything about one payment, for the admin's details page: the list row plus the customer's email,
// the booking's status and the gateway's references
export const presentPaymentDetails = async (record: TransactionRecord, viewer: Viewer) => {
  const [[row], customer, booking] = await Promise.all([
    presentPayments([record], viewer),
    User.findById(record.customer).select("email").lean(),
    Booking.findById(record.booking).select("status paymentStatus").lean(),
  ]);

  return {
    ...row,
    customerEmail: customer?.email ?? null,
    bookingStatus: booking?.status ?? null,
    bookingPaymentStatus: booking?.paymentStatus ?? null,
    // the Stripe references are for the admin only
    gatewayRef: viewer.role === "admin" ? (record.gatewayRef ?? null) : null,
    paymentIntent: viewer.role === "admin" ? (record.paymentIntent ?? null) : null,
    updatedAt: record.updatedAt ?? record.createdAt,
  };
};
