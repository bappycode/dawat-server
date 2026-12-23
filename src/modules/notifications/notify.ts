import type { Types } from "mongoose";
import type { BookingStatus } from "../bookings/booking.model.js";
import { User } from "../users/user.model.js";
import { Notification, type NotificationFields } from "./notification.model.js";

type NewNotification = Pick<NotificationFields, "user" | "type" | "title" | "message" | "link">;

// Saving a notification must never break the booking or payment it is about, so a failure is only logged
const notify = async (...notifications: NewNotification[]) => {
  try {
    await Notification.insertMany(notifications);
  } catch (error) {
    console.error("Could not save a notification:", error);
  }
};

// The parts of a booking that the messages need
type BookingInfo = {
  _id: Types.ObjectId;
  customer: Types.ObjectId;
  manager: Types.ObjectId;
  packageSnapshot: { name: string };
};

const linkFor = (role: "customer" | "manager", booking: BookingInfo) => `/dashboard/${role}/bookings/${booking._id}`;

export const notifyNewBooking = (booking: BookingInfo) =>
  notify({
    user: booking.manager,
    type: "booking_request",
    title: "New booking request",
    message: `A customer wants to book ${booking.packageSnapshot.name}.`,
    link: linkFor("manager", booking),
  });

// What the customer is told when the caterer moves the booking to each status
const statusMessages: Partial<Record<BookingStatus, { title: string; text: string }>> = {
  confirmed: { title: "Booking accepted", text: "was accepted by the caterer." },
  rejected: { title: "Booking rejected", text: "was rejected. Open it to see the reason." },
  preparation: { title: "Preparation started", text: "is being prepared." },
  in_progress: { title: "Event started", text: "is in progress." },
  completed: { title: "Event completed", text: "is completed. You can pay now." },
};

// `by` is who made the change. A cancel by the admin is told to both sides, a cancel by the customer to the caterer.
export const notifyStatusChange = async (booking: BookingInfo, status: BookingStatus, by: "customer" | "manager" | "admin") => {
  const { name } = booking.packageSnapshot;

  if (status === "cancelled" && by === "admin") {
    await notify(
      {
        user: booking.customer,
        type: "booking_status",
        title: "Booking cancelled",
        message: `Your booking for ${name} was cancelled by an admin. Open it to see the reason.`,
        link: linkFor("customer", booking),
      },
      {
        user: booking.manager,
        type: "booking_status",
        title: "Booking cancelled",
        message: `The request for ${name} was cancelled by an admin.`,
        link: linkFor("manager", booking),
      },
    );
    return;
  }

  // Otherwise only the customer cancels, so the caterer is the one to tell
  if (status === "cancelled") {
    await notify({
      user: booking.manager,
      type: "booking_status",
      title: "Booking cancelled",
      message: `The request for ${name} was cancelled by the customer.`,
      link: linkFor("manager", booking),
    });
    return;
  }

  const message = statusMessages[status];
  if (message) {
    await notify({
      user: booking.customer,
      type: "booking_status",
      title: message.title,
      message: `Your booking for ${name} ${message.text}`,
      link: linkFor("customer", booking),
    });
  }
};

// A reported issue goes to every admin
export const notifyIssueReported = async (booking: BookingInfo) => {
  const admins = await User.find({ role: "admin" }).select("_id").lean();

  await notify(
    ...admins.map((admin) => ({
      user: admin._id,
      type: "booking_issue" as const,
      title: "Booking issue reported",
      message: `A customer reported a problem with ${booking.packageSnapshot.name}.`,
      link: `/dashboard/admin/bookings/${booking._id}`,
    })),
  );
};

export const notifyIssueResolved = (booking: BookingInfo) =>
  notify({
    user: booking.customer,
    type: "booking_issue",
    title: "Your issue was answered",
    message: `An admin replied about ${booking.packageSnapshot.name}.`,
    link: linkFor("customer", booking),
  });

// A successful payment is told to both sides
export const notifyPayment = (booking: BookingInfo, amount: number) => {
  const taka = `৳${amount.toLocaleString("en-US")}`;
  const { name } = booking.packageSnapshot;

  return notify(
    {
      user: booking.customer,
      type: "payment",
      title: "Payment successful",
      message: `You paid ${taka} for ${name}.`,
      link: linkFor("customer", booking),
    },
    {
      user: booking.manager,
      type: "payment",
      title: "Payment received",
      message: `You received ${taka} for ${name}.`,
      link: linkFor("manager", booking),
    },
  );
};
