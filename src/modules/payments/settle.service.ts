import type Stripe from "stripe";
import { getStripe, toPaymentError } from "../../config/stripe.js";
import { AppError } from "../../utils/app-error.js";
import { Booking } from "../bookings/booking.model.js";
import { notifyPayment } from "../notifications/notify.js";
import { toPaisa } from "./payment-amount.js";
import { Transaction } from "./transaction.model.js";

// MongoDB's error code for "this value must be unique"
const isDuplicateKey = (error: unknown) => typeof error === "object" && error !== null && "code" in error && error.code === 11000;

// Marks a paid Stripe Checkout Session as paid in our database.
// Two things call it (the Stripe webhook and the confirm endpoint), so it is safe to run many times.
export const settleSession = async (session: Stripe.Checkout.Session) => {
  if (session.payment_status !== "paid") {
    return;
  }

  const transaction = await Transaction.findOne({ gatewayRef: session.id });
  if (!transaction) {
    return; // not one of our payments
  }

  // Stripe must have charged exactly what we asked for
  if (session.amount_total !== toPaisa(transaction.amount) || session.currency !== "bdt") {
    console.error(`Payment ${transaction.transactionId}: Stripe says ${session.amount_total} ${session.currency}, we expected ${toPaisa(transaction.amount)} bdt`);
    return;
  }

  // Only a pending transaction can become paid. The partial unique index on booking refuses a second paid one.
  let justPaid = false; // true only for the ONE call that made it paid, so people are told once
  try {
    const update = await Transaction.updateOne(
      { _id: transaction._id, status: "pending" },
      {
        $set: {
          status: "paid",
          paidAt: new Date(),
          method: session.payment_method_types[0],
          paymentIntent: typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id,
        },
      },
    );
    justPaid = update.modifiedCount === 1;
  } catch (error) {
    if (isDuplicateKey(error)) {
      console.error(`Payment ${transaction.transactionId}: the booking was already paid by another payment. It needs a refund.`);
      return;
    }
    throw error;
  }

  // Runs even when the transaction was already paid, so a crash between the two updates repairs itself
  if (await Transaction.exists({ _id: transaction._id, status: "paid" })) {
    await Booking.updateOne({ _id: transaction.booking, paymentStatus: { $ne: "paid" } }, { $set: { paymentStatus: "paid" } });
  }

  if (justPaid) {
    const booking = await Booking.findById(transaction.booking).select("customer manager packageSnapshot.name").lean();
    if (booking) {
      await notifyPayment(booking, transaction.amount);
    }
  }
};

// The customer did not pay in time (or the payment failed): the Pay button comes back
export const failSession = async (sessionId: string) => {
  const transaction = await Transaction.findOneAndUpdate({ gatewayRef: sessionId, status: "pending" }, { $set: { status: "failed" } });

  if (transaction) {
    await Booking.updateOne({ _id: transaction.booking, paymentStatus: "pending" }, { $set: { paymentStatus: "failed" } });
  }
};

// "I am back from Stripe": ask Stripe directly whether this customer's session was paid.
// This is the backup for the webhook, and the only way to test payments on a laptop without the Stripe CLI.
export const confirmPayment = async (customerId: string, sessionId: string) => {
  const transaction = await Transaction.findOne({ gatewayRef: sessionId, customer: customerId });
  if (!transaction) {
    throw new AppError("Payment not found", 404);
  }

  try {
    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    await (session.status === "expired" ? failSession(sessionId) : settleSession(session));
  } catch (error) {
    throw toPaymentError(error);
  }

  const [latest, booking] = await Promise.all([Transaction.findById(transaction._id), Booking.findById(transaction.booking)]);
  return { transactionStatus: latest?.status, paymentStatus: booking?.paymentStatus };
};
