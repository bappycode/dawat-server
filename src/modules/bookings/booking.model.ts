import { model, Schema, type Types } from "mongoose";
import { menuItemCategories, type MenuItemCategory } from "../packages/package.model.js";

export const eventTypes = ["wedding", "corporate", "birthday", "outdoor", "family", "other"] as const;
export const bookingStatuses = [
  "pending",
  "confirmed",
  "preparation",
  "in_progress",
  "completed",
  "rejected",
  "cancelled",
] as const;
// A booking in one of these statuses still needs the caterer's work, so its package cannot be deleted
export const activeBookingStatuses = ["pending", "confirmed", "preparation", "in_progress"] as const;
export const paymentStatuses =["unpaid", "pending", "paid", "failed", "refunded"] as const;

export type EventType = (typeof eventTypes)[number];
export type BookingStatus = (typeof bookingStatuses)[number];
export type PaymentStatus = (typeof paymentStatuses)[number];

// A copy of the package as it was when the customer booked. Later edits never change it.
type PackageSnapshot = {
  name: string;
  image?: string; // the cover photo
  categoryName: string;
  pricePerPerson: number;
  minGuests: number;
  menuItems: { name: string; description?: string; category: MenuItemCategory; image?: string }[];
};

// One line of the booking's history: what it became, when, who did it
type StatusChange = {
  status: BookingStatus;
  at: Date;
  by: Types.ObjectId;
  note?: string;
};

export const issueStatuses = ["open", "resolved"] as const;

// A problem the customer reported about the booking. The admin answers it.
type BookingIssue = {
  message: string;
  reportedAt: Date;
  status: (typeof issueStatuses)[number];
  reply?: string;
  resolvedAt?: Date;
};

export type BookingFields = {
  customer: Types.ObjectId;
  manager: Types.ObjectId; // copied from the package, so a manager's list is one simple query
  package: Types.ObjectId;
  packageSnapshot: PackageSnapshot;
  eventType: EventType;
  eventDate: Date; // the day of the event, stored as that day at 00:00 UTC
  location: { address: string; city: string };
  guestCount: number;
  contactPhone: string;
  specialRequirements?: string;
  pricePerPerson: number; // copied from the package in the database, never from the client
  totalAmount: number; // pricePerPerson x guestCount, worked out by the server
  status: BookingStatus;
  statusHistory: StatusChange[];
  rejectionReason?: string;
  paymentStatus: PaymentStatus;
  issue?: BookingIssue;
  createdAt?: Date;
  updatedAt?: Date;
};

const wholeNumber = {
  validator: Number.isInteger,
  message: "{PATH} must be a whole number",
};

const snapshotMenuItemSchema = new Schema(
  {
    name: { type: String, required: true },
    description: String,
    category: { type: String, enum: menuItemCategories, required: true },
    image: String,
  },
  { _id: false },
);

const snapshotSchema = new Schema<PackageSnapshot>(
  {
    name: { type: String, required: true },
    image: String,
    categoryName: { type: String, required: true },
    pricePerPerson: { type: Number, required: true },
    minGuests: { type: Number, required: true },
    menuItems: { type: [snapshotMenuItemSchema], default: [] },
  },
  { _id: false },
);

const statusChangeSchema = new Schema<StatusChange>(
  {
    status: { type: String, enum: bookingStatuses, required: true },
    at: { type: Date, required: true, default: Date.now },
    by: { type: Schema.Types.ObjectId, ref: "User", required: true },
    note: String,
  },
  { _id: false },
);

const issueSchema = new Schema<BookingIssue>(
  {
    message: { type: String, required: true, trim: true },
    reportedAt: { type: Date, required: true },
    status: { type: String, enum: issueStatuses, required: true },
    reply: { type: String, trim: true },
    resolvedAt: Date,
  },
  { _id: false },
);

const bookingSchema = new Schema<BookingFields>(
  {
    customer: { type: Schema.Types.ObjectId, ref: "User", required: true },
    manager: { type: Schema.Types.ObjectId, ref: "User", required: true },
    package: { type: Schema.Types.ObjectId, ref: "Package", required: true },
    packageSnapshot: { type: snapshotSchema, required: true },
    eventType: { type: String, enum: eventTypes, required: true },
    eventDate: { type: Date, required: true },
    location: {
      address: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true },
    },
    guestCount: { type: Number, required: true, min: 1, validate: wholeNumber },
    contactPhone: { type: String, required: true, trim: true },
    specialRequirements: { type: String, trim: true },
    pricePerPerson: { type: Number, required: true, min: 1, validate: wholeNumber },
    totalAmount: { type: Number, required: true, min: 1, validate: wholeNumber },
    status: { type: String, enum: bookingStatuses, default: "pending" },
    statusHistory: { type: [statusChangeSchema], default: [] },
    rejectionReason: { type: String, trim: true },
    paymentStatus: { type: String, enum: paymentStatuses, default: "unpaid" },
    issue: issueSchema,
  },
  { timestamps: true, versionKey: false },
);

bookingSchema.index({ customer: 1, createdAt: -1 }); // a customer's list
bookingSchema.index({ manager: 1, status: 1, eventDate: 1 }); // a manager's list and its tabs
bookingSchema.index({ status: 1, paymentStatus: 1 }); // "awaiting payment" and the stats later
bookingSchema.index({ package: 1, status: 1 }); // "does this package have active bookings?"

export const Booking = model<BookingFields>("Booking", bookingSchema);
