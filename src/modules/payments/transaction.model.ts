import { model, Schema, type Types } from "mongoose";

export const transactionStatuses = ["pending", "paid", "failed", "refunded"] as const;
export type TransactionStatus = (typeof transactionStatuses)[number];

export type TransactionFields = {
  booking: Types.ObjectId;
  customer: Types.ObjectId;
  manager: Types.ObjectId;
  amount: number; // the booking total in whole BDT, copied from the booking by the server
  currency: "BDT";
  chargedCurrency: "bdt" | "usd"; // what Stripe was actually asked to charge
  chargedAmount: number; // in Stripe's smallest unit; a payment is accepted only if Stripe confirms exactly this
  transactionId: string; // our readable id, like TXN-20261220-7H3KQ9ZD
  gateway: "stripe";
  gatewayRef?: string; // the Stripe Checkout Session id (filled right after the session is created)
  paymentIntent?: string; // Stripe's payment id, filled when paid
  method?: string; // for example "card", filled when paid
  status: TransactionStatus;
  paidAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
};

const transactionSchema = new Schema<TransactionFields>(
  {
    booking: { type: Schema.Types.ObjectId, ref: "Booking", required: true },
    customer: { type: Schema.Types.ObjectId, ref: "User", required: true },
    manager: { type: Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true, min: 1, validate: { validator: Number.isInteger, message: "{PATH} must be a whole number" } },
    currency: { type: String, enum: ["BDT"], default: "BDT" },
    chargedCurrency: { type: String, enum: ["bdt", "usd"], required: true },
    chargedAmount: { type: Number, required: true, min: 1 },
    transactionId: { type: String, required: true },
    gateway: { type: String, enum: ["stripe"], default: "stripe" },
    gatewayRef: String,
    paymentIntent: String,
    method: String,
    status: { type: String, enum: transactionStatuses, default: "pending" },
    paidAt: Date,
  },
  { timestamps: true, versionKey: false },
);

transactionSchema.index({ transactionId: 1 }, { unique: true });
// A transaction has no session id for a moment after it is created, so only real ids must be unique
transactionSchema.index({ gatewayRef: 1 }, { unique: true, partialFilterExpression: { gatewayRef: { $type: "string" } } });
// The database itself refuses a second PAID transaction for one booking (Spec 05, duplicate protection)
transactionSchema.index({ booking: 1 }, { unique: true, partialFilterExpression: { status: "paid" } });
transactionSchema.index({ customer: 1, createdAt: -1 }); // a customer's history
transactionSchema.index({ manager: 1, createdAt: -1 }); // a manager's history

export const Transaction = model<TransactionFields>("Transaction", transactionSchema);
