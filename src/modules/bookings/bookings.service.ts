import { type QueryFilter, Types } from "mongoose";
import { AppError } from "../../utils/app-error.js";
import { isObjectId } from "../../utils/object-id.js";
import { publicPackageFilter } from "../packages/package-visibility.js";
import { Package } from "../packages/package.model.js";
import { User } from "../users/user.model.js";
import { Booking, type BookingFields } from "./booking.model.js";
import { type BookingRecord, presentBooking, presentBookings, type Viewer } from "./booking.presenter.js";
import type { CreateBookingBody, ListBookingsQuery } from "./booking.validation.js";

// Every read starts from this filter. It is what makes a booking "mine":
// a customer owns the bookings they made, a manager owns the bookings of their packages.
// Someone else's booking, a made-up id and a missing id all look the same: not found.
const myBookings = (viewer: Viewer): QueryFilter<BookingFields> =>
  viewer.role === "customer" ? { customer: new Types.ObjectId(viewer.id) } : { manager: new Types.ObjectId(viewer.id) };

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

  return presentBooking(created.toObject(), { id: customerId, role: "customer" });
};

// The viewer's bookings, newest first, one page at a time
export const listBookings = async (viewer: Viewer, query: ListBookingsQuery) => {
  const filter = myBookings(viewer);

  if (query.status !== "all") {
    filter.status = query.status;
  }

  const [records, total] = await Promise.all([
    Booking.find(filter)
      .sort({ createdAt: -1, _id: -1 }) // _id last, so pages never repeat or skip a booking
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
