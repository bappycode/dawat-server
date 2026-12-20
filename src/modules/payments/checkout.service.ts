import type { Types } from "mongoose";
import { env } from "../../config/env.js";
import { getStripe, toPaymentError } from "../../config/stripe.js";
import { AppError } from "../../utils/app-error.js";
import { isObjectId } from "../../utils/object-id.js";
import { Booking, type BookingFields } from "../bookings/booking.model.js";
import { ManagerProfile } from "../manager-profiles/manager-profile.model.js";
import { User } from "../users/user.model.js";
import { toPaisa } from "./payment-amount.js";
import { settleSession } from "./settle.service.js";
import { Transaction } from "./transaction.model.js";
import { newTransactionId } from "./transaction-id.js";

const sessionMinutes = 31; // Stripe needs a session to last at least 30 minutes

// Before a new payment starts, any earlier unfinished attempt for this booking is closed,
// so the customer can never pay twice by keeping two tabs open.
const closeOldAttempts = async (bookingId: Types.ObjectId) => {
  const stripe = getStripe();

  for (const attempt of await Transaction.find({ booking: bookingId, status: "pending" })) {
    if (attempt.gatewayRef) {
      const session = await stripe.checkout.sessions.retrieve(attempt.gatewayRef);

      // The old attempt was actually paid (the webhook has not arrived yet): record it and stop here
      if (session.payment_status === "paid") {
        await settleSession(session);
        throw new AppError("This booking is already paid", 409);
      }
      if (session.status === "open") {
        await stripe.checkout.sessions.expire(session.id);
      }
    }
    await Transaction.updateOne({ _id: attempt._id }, { $set: { status: "failed" } });
  }
};

// The names Stripe shows on its page, so the customer can see the payment is really theirs.
// For example: description "Caterer: Dhaka Feasts · Event on 26 Dec 2026" and message "Paying as Rahim Uddin (rahim@example.com)"
const describeBooking = async (booking: BookingFields, customerEmail: string) => {
  const [customer, business] = await Promise.all([
    User.findById(booking.customer).select("name").lean(),
    ManagerProfile.findOne({ user: booking.manager }).select("businessName").lean(),
  ]);
  const eventDay = booking.eventDate.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

  return {
    description: `Caterer: ${business?.businessName ?? "Catering partner"} · Event on ${eventDay}`,
    payerMessage: `Paying as ${customer?.name ?? "customer"} (${customerEmail})`,
  };
};

// The customer clicks Pay. Returns the Stripe page address; the web app sends the browser there.
// The amount comes from the booking in the database. The request only says WHICH booking.
export const startCheckout = async (customerId: string, customerEmail: string, bookingId: string) => {
  if (!isObjectId(bookingId)) {
    throw new AppError("Booking not found", 404);
  }

  const booking = await Booking.findOne({ _id: bookingId, customer: customerId });
  if (!booking) {
    throw new AppError("Booking not found", 404);
  }
  if (booking.status !== "completed") {
    throw new AppError("This booking is not completed yet", 409);
  }
  if (booking.paymentStatus === "paid" || booking.paymentStatus === "refunded") {
    throw new AppError("This booking is already paid", 409);
  }

  const { description, payerMessage } = await describeBooking(booking, customerEmail);
  const bookingPage = `${env.CLIENT_URL}/dashboard/customer/bookings/${bookingId}`;

  try {
    await closeOldAttempts(booking._id);

    const transaction = await Transaction.create({
      booking: booking._id,
      customer: booking.customer,
      manager: booking.manager,
      amount: booking.totalAmount,
      transactionId: newTransactionId(),
    });

    try {
      const session = await getStripe().checkout.sessions.create({
        mode: "payment",
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "bdt",
              unit_amount: toPaisa(booking.totalAmount),
              product_data: { name: `Catering: ${booking.packageSnapshot.name} (${booking.guestCount} guests)`, description },
            },
          },
        ],
        client_reference_id: bookingId,
        metadata: { bookingId, transactionId: transaction.transactionId },
        customer_email: customerEmail,
        custom_text: { submit: { message: payerMessage } }, // shown next to the Pay button
        payment_intent_data: { description: `${description} · ${payerMessage}` }, // also shows in your Stripe dashboard
        expires_at: Math.floor(Date.now() / 1000) + sessionMinutes * 60,
        success_url: `${bookingPage}?payment=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${bookingPage}?payment=cancelled`,
      });

      transaction.gatewayRef = session.id;
      await transaction.save();
      await Booking.updateOne({ _id: booking._id, paymentStatus: { $ne: "paid" } }, { $set: { paymentStatus: "pending" } });

      return { url: session.url, transactionId: transaction.transactionId };
    } catch (error) {
      transaction.status = "failed"; // this attempt never reached the customer
      await transaction.save();
      throw error;
    }
  } catch (error) {
    throw toPaymentError(error);
  }
};
