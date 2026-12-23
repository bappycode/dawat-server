import type { Types } from "mongoose";
import { ManagerProfile } from "../manager-profiles/manager-profile.model.js";
import { Review } from "../reviews/review.model.js";
import { User } from "../users/user.model.js";
import type { BookingFields } from "./booking.model.js";

// A booking as read from the database (.lean())
export type BookingRecord = BookingFields & { _id: Types.ObjectId };

// Who is asking. Each role sees the same booking a little differently: an admin sees both names.
export type Viewer = { id: string; role: "customer" | "manager" | "admin" };

type Business = { name: string; phone?: string; address?: string };

// The names that are not stored on the booking. A customer needs the business, a manager needs the customer,
// an admin needs both.
export type People = { customerNames: Map<string, string>; businesses: Map<string, Business> };

export const loadPeople = async (records: BookingRecord[], viewer: Viewer): Promise<People> => {
  const people: People = { customerNames: new Map(), businesses: new Map() };

  if (viewer.role !== "customer") {
    const ids = [...new Set(records.map((record) => String(record.customer)))];
    const customers = await User.find({ _id: { $in: ids } }).select("name").lean();
    for (const customer of customers) people.customerNames.set(String(customer._id), customer.name);
  }

  if (viewer.role !== "manager") {
    const ids = [...new Set(records.map((record) => String(record.manager)))];
    const profiles = await ManagerProfile.find({ user: { $in: ids } }).select("user businessName phone address").lean();
    for (const profile of profiles) {
      people.businesses.set(String(profile.user), { name: profile.businessName, phone: profile.phone, address: profile.address });
    }
  }

  return people;
};

// "Awaiting payment" is worked out, never stored
const isAwaitingPayment = (record: BookingRecord) => record.status === "completed" && record.paymentStatus !== "paid";

// One row of a bookings list
const toListItem = (record: BookingRecord, viewer: Viewer, people: People) => ({
  id: String(record._id),
  packageId: String(record.package),
  packageName: record.packageSnapshot.name,
  packageImage: record.packageSnapshot.image ?? null,
  eventType: record.eventType,
  eventDate: record.eventDate,
  guestCount: record.guestCount,
  totalAmount: record.totalAmount,
  status: record.status,
  paymentStatus: record.paymentStatus,
  awaitingPayment: isAwaitingPayment(record),
  createdAt: record.createdAt,
  // a reported issue is between the customer and the admin
  ...(viewer.role !== "manager" && { issueStatus: record.issue?.status ?? null }),
  // The other side of the booking
  ...(viewer.role !== "customer" && { customerName: people.customerNames.get(String(record.customer)) ?? "Customer" }),
  ...(viewer.role !== "manager" && { businessName: people.businesses.get(String(record.manager))?.name ?? "Caterer" }),
});

// The full booking for the details page
const toDetails = (record: BookingRecord, viewer: Viewer, people: People) => ({
  ...toListItem(record, viewer, people),
  location: { address: record.location.address, city: record.location.city },
  contactPhone: record.contactPhone,
  specialRequirements: record.specialRequirements,
  pricePerPerson: record.pricePerPerson,
  snapshot: {
    name: record.packageSnapshot.name,
    image: record.packageSnapshot.image,
    categoryName: record.packageSnapshot.categoryName,
    pricePerPerson: record.packageSnapshot.pricePerPerson,
    minGuests: record.packageSnapshot.minGuests,
    menuItems: record.packageSnapshot.menuItems.map((item) => ({
      name: item.name,
      description: item.description,
      category: item.category,
      image: item.image,
    })),
  },
  statusHistory: record.statusHistory.map((change) => ({ status: change.status, at: change.at, note: change.note })),
  rejectionReason: record.rejectionReason,
  ...(viewer.role !== "manager" &&
    record.issue && {
      issue: {
        message: record.issue.message,
        reportedAt: record.issue.reportedAt,
        status: record.issue.status,
        reply: record.issue.reply,
        resolvedAt: record.issue.resolvedAt,
      },
    }),
  // Managers see who booked (the phone is the one typed on the booking). Customers see the business.
  // An admin sees both sides.
  ...(viewer.role !== "customer" && {
    customer: { name: people.customerNames.get(String(record.customer)) ?? "Customer", phone: record.contactPhone },
  }),
  ...(viewer.role !== "manager" && { business: people.businesses.get(String(record.manager)) ?? { name: "Caterer" } }),
});

export const presentBookings = async (records: BookingRecord[], viewer: Viewer) => {
  const people = await loadPeople(records, viewer);
  return records.map((record) => toListItem(record, viewer, people));
};

export const presentBooking = async (record: BookingRecord, viewer: Viewer) => {
  const [people, review] = await Promise.all([
    loadPeople([record], viewer),
    Review.findOne({ booking: record._id }).select("rating comment createdAt").lean(),
  ]);

  // review is null until the customer writes one
  return { ...toDetails(record, viewer, people), review: review && { rating: review.rating, comment: review.comment, createdAt: review.createdAt } };
};
