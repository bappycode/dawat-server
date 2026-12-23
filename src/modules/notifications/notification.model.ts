import { model, Schema, type Types } from "mongoose";

export const notificationTypes = ["booking_request", "booking_status", "booking_issue", "payment"] as const;

export type NotificationFields = {
  user: Types.ObjectId; // who it is for
  type: (typeof notificationTypes)[number];
  title: string;
  message: string;
  link: string; // the page on the website that it is about
  isRead: boolean;
  createdAt?: Date;
};

const notificationSchema = new Schema<NotificationFields>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: notificationTypes, required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    link: { type: String, required: true },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

notificationSchema.index({ user: 1, createdAt: -1 }); // one person's list, newest first

export const Notification = model<NotificationFields>("Notification", notificationSchema);
