import { type QueryFilter, Types } from "mongoose";
import { AppError } from "../../utils/app-error.js";
import { escapeRegex } from "../../utils/escape-regex.js";
import { isObjectId } from "../../utils/object-id.js";
import { publicPackageFilter } from "../packages/package-visibility.js";
import { Package } from "../packages/package.model.js";
import { User } from "../users/user.model.js";
import { activeBookingStatuses, Booking, type BookingFields, type BookingStatus } from "./booking.model.js";
import { type BookingRecord, presentBooking, presentBookings, type Viewer } from "./booking.presenter.js";
import type { AdminCancelBody, CreateBookingBody, DecisionBody, ListBookingsQuery, ProgressBody, ReportIssueBody, ResolveIssueBody } from "./booking.validation.js";
import { notifyNewBooking, notifyStatusChange, notifyIssueReported, notifyIssueResolved } from "../notifications/notify.js";

// Every read starts from this filter. It is what makes a booking "mine":
// a customer owns the bookings they made, a manager owns the bookings of their packages.
// Someone else's booking, a made-up id and a missing id all look the same: not found.
const myBookings = (viewer: Viewer): QueryFilter<BookingFields> => {
  if (viewer.role === "admin") return {}; // the admin reads every booking

  return viewer.role === "customer" ? { customer: new Types.ObjectId(viewer.id) } : { manager: new Types.ObjectId(viewer.id) };
};

type CategoryRef = { name: string; isActive: boolean } | null;

// A customer books a package. The body only says WHICH package and the event details.
// The price, the total, the manager and the package details all come from the database.
export const createBooking = async (customerId: string, input: CreateBookingBody) => {
  const item = await Package.findOne({ _id: input.packageId, ...publicPackageFilter })
    .populate<{ category: CategoryRef }>("category", "name isActive")
    .lean();

  // Same rule as the public package page: unpublished, deleted, hidden or in a switched-off category = not found
  if (!item || !item.category?.isActive) {
    throw new AppError("Package not found", 404);
  }
  // A package of a suspended manager cannot be booked either
  if (!(await User.exists({ _id: item.manager, status: "active" }))) {
    throw new AppError("Package not found", 404);
  }

  if (input.guestCount < item.minGuests) {
    throw new AppError("Validation failed", 400, [
      { field: "guestCount", message: `This package needs at least ${item.minGuests} guests` },
    ]);
  }

  const created = await Booking.create({
    customer: new Types.ObjectId(customerId),
    manager: item.manager,
    package: item._id,
    packageSnapshot: {
      name: item.name,
      image: item.images[0],
      categoryName: item.category.name,
      pricePerPerson: item.pricePerPerson,
      minGuests: item.minGuests,
      menuItems: item.menuItems.map(({ name, description, category, image }) => ({ name, description, category, image })),
    },
    eventType: input.eventType,
    eventDate: input.eventDate,
    location: input.location,
    guestCount: input.guestCount,
    contactPhone: input.contactPhone,
    specialRequirements: input.specialRequirements,
    pricePerPerson: item.pricePerPerson,
    totalAmount: item.pricePerPerson * input.guestCount, // the server's sum, never the client's
    statusHistory: [{ status: "pending", at: new Date(), by: new Types.ObjectId(customerId) }],
  });

  await notifyNewBooking(created.toObject());

  return presentBooking(created.toObject(), { id: customerId, role: "customer" });
};

const upcomingStatuses: BookingStatus[] = ["confirmed", "preparation", "in_progress"];

// The extra filters of the admin's bookings page. Only an admin gets them: for anyone else a
// "customer" filter could replace the "only my bookings" rule, so they are never applied.
const adminFilters = async (query: ListBookingsQuery) => {
  const filter: QueryFilter<BookingFields> = {};

  if (query.manager) {
    filter.manager = new Types.ObjectId(query.manager);
  }
  if (query.paymentStatus !== "all") {
    filter.paymentStatus = query.paymentStatus;
  }
  if (query.eventFrom || query.eventTo) {
    filter.eventDate = { ...(query.eventFrom && { $gte: query.eventFrom }), ...(query.eventTo && { $lte: query.eventTo }) };
  }
  if (query.search) {
    // The customer's name lives on the user, so find the matching people first
    const people = await User.find({ name: { $regex: escapeRegex(query.search), $options: "i" } })
      .select("_id")
      .limit(200)
      .lean();
    filter.customer = { $in: people.map((person) => person._id) };
  }
  if (query.customer) {
    filter.customer = new Types.ObjectId(query.customer); // one person's bookings, on their details page
  }
  if (query.issue !== "all") {
    filter["issue.status"] = query.issue;
  }

  return filter;
};

// The viewer's bookings, newest first, one page at a time
export const listBookings = async (viewer: Viewer, query: ListBookingsQuery) => {
  const filter: QueryFilter<BookingFields> = { ...myBookings(viewer), ...(viewer.role === "admin" && (await adminFilters(query))) };

  if (query.status === "upcoming") {
    filter.status = { $in: upcomingStatuses }; // accepted and not yet completed: the events page
  } else if (query.status !== "all") {
    filter.status = query.status;
  }

  const [records, total] = await Promise.all([
    Booking.find(filter)
      .sort(query.status === "upcoming" ? { eventDate: 1, _id: 1 } : { createdAt: -1, _id: -1 }) // soonest event, else newest
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean<BookingRecord[]>(),
    Booking.countDocuments(filter),
  ]);

  return {
    items: await presentBookings(records, viewer),
    meta: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) },
  };
};

// One booking with everything the details page needs
export const getBooking = async (viewer: Viewer, id: string) => {
  if (!isObjectId(id)) {
    throw new AppError("Booking not found", 404);
  }

  const record = await Booking.findOne({ _id: id, ...myBookings(viewer) }).lean<BookingRecord>();

  if (!record) {
    throw new AppError("Booking not found", 404);
  }

  return presentBooking(record, viewer);
};

// ---------------------------------------------------------------------------
// Status changes. Every one goes through moveBooking, so the rules live in one place.
// ---------------------------------------------------------------------------

type Move = {
  viewer: Viewer;
  id: string;
  from: BookingStatus | BookingStatus[]; // the only status(es) it may move FROM
  to: BookingStatus;
  note?: string;
  extra?: Partial<Pick<BookingFields, "rejectionReason">>; // other fields to set in the same update
};

// Changes the status in ONE database update. The filter says "this booking, mine, and still in the
// status we expect", so if two requests arrive together, only the first finds it in that status:
// the second finds nothing to change and gets a 409. No "read, check, save" gap for them to slip through.
const moveBooking = async ({ viewer, id, from, to, note, extra }: Move) => {
  if (!isObjectId(id)) {
    throw new AppError("Booking not found", 404);
  }

  const record = await Booking.findOneAndUpdate(
    { _id: id, ...myBookings(viewer), status: { $in: [from].flat() } },
    {
      $set: { status: to, ...extra },
      $push: { statusHistory: { status: to, at: new Date(), by: new Types.ObjectId(viewer.id), note } },
    },
    { new: true },
  ).lean<BookingRecord>();

  if (record) {
    await notifyStatusChange(record, to, viewer.role);
    return presentBooking(record, viewer);
  }

  // Nothing changed. Either the booking is not theirs (or does not exist), or it is in the wrong status.
  if (!(await Booking.exists({ _id: id, ...myBookings(viewer) }))) {
    throw new AppError("Booking not found", 404);
  }
  throw new AppError(`This booking cannot be moved to "${to}" from its current status`, 409);
};

// The customer withdraws a request that nobody has answered yet
export const cancelBooking = (customerId: string, id: string) =>
  moveBooking({ viewer: { id: customerId, role: "customer" }, id, from: "pending", to: "cancelled" });

// The admin stops an inappropriate or fraudulent booking at any step before it is completed.
// The reason goes into the booking's history, where the customer and the caterer can read it.
export const adminCancelBooking = (adminId: string, id: string, body: AdminCancelBody) =>
  moveBooking({ viewer: { id: adminId, role: "admin" }, id, from: [...activeBookingStatuses], to: "cancelled", note: body.reason });

// The manager accepts (-> confirmed) or rejects (-> rejected, with the reason)
export const decideBooking = (managerId: string, id: string, body: DecisionBody) => {
  const viewer: Viewer = { id: managerId, role: "manager" };

  return body.action === "accept"
    ? moveBooking({ viewer, id, from: "pending", to: "confirmed" })
    : moveBooking({ viewer, id, from: "pending", to: "rejected", note: body.reason, extra: { rejectionReason: body.reason } });
};

// Each progress step may only follow the one before it
const stepBefore = { preparation: "confirmed", in_progress: "preparation", completed: "in_progress" } as const;

export const progressBooking = (managerId: string, id: string, body: ProgressBody) =>
  moveBooking({ viewer: { id: managerId, role: "manager" }, id, from: stepBefore[body.status], to: body.status });

// ---------------------------------------------------------------------------
// Reported issues
// ---------------------------------------------------------------------------

// The customer tells the admin that something is wrong. One open issue per booking:
// the filter does the check, so two requests at once cannot both get in.
export const reportIssue = async (customerId: string, id: string, { message }: ReportIssueBody) => {
  const viewer: Viewer = { id: customerId, role: "customer" };
  if (!isObjectId(id)) {
    throw new AppError("Booking not found", 404);
  }

  const record = await Booking.findOneAndUpdate(
    { _id: id, ...myBookings(viewer), "issue.status": { $ne: "open" } },
    { $set: { issue: { message, reportedAt: new Date(), status: "open" } } },
    { returnDocument: "after" },
  ).lean<BookingRecord>();

  if (record) {
    await notifyIssueReported(record);
    return presentBooking(record, viewer);
  }

  if (!(await Booking.exists({ _id: id, ...myBookings(viewer) }))) {
    throw new AppError("Booking not found", 404);
  }
  throw new AppError("This booking already has an open issue", 409);
};

// The admin answers the issue, and the customer is told
export const resolveIssue = async (adminId: string, id: string, { reply }: ResolveIssueBody) => {
  if (!isObjectId(id)) {
    throw new AppError("Booking not found", 404);
  }

  const record = await Booking.findOneAndUpdate(
    { _id: id, "issue.status": "open" },
    { $set: { "issue.status": "resolved", "issue.reply": reply, "issue.resolvedAt": new Date() } },
    { returnDocument: "after" },
  ).lean<BookingRecord>();

  if (!record) {
    throw new AppError("This booking has no open issue", 409);
  }

  await notifyIssueResolved(record);
  return presentBooking(record, { id: adminId, role: "admin" });
};
