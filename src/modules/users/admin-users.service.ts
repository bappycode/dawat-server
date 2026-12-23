import type { QueryFilter, Types } from "mongoose";
import { AppError } from "../../utils/app-error.js";
import { escapeRegex } from "../../utils/escape-regex.js";
import { isObjectId } from "../../utils/object-id.js";
import { activeBookingStatuses, Booking } from "../bookings/booking.model.js";
import { ManagerProfile } from "../manager-profiles/manager-profile.model.js";
import { Package } from "../packages/package.model.js";
import { User } from "./user.model.js";
import type { ListUsersQuery } from "./users.validation.js";

// What the admin sees of a person. Nothing about passwords or sessions lives in this collection.
const userFields = "name email image role status createdAt";

// How many documents each person has, counted in ONE query for the whole page
const countPerPerson = async (rows: Promise<{ _id: Types.ObjectId; count: number }[]>) =>
  new Map((await rows).map((row) => [String(row._id), row.count]));

// One page of people, newest first
const findUsers = (filter: QueryFilter<unknown>, skip: number, limit: number) =>
  User.find(filter)
    .select(userFields)
    .sort({ createdAt: -1, _id: -1 }) // _id last, so pages never repeat or skip a person
    .skip(skip)
    .limit(limit)
    .lean();

// Turns database users into the rows of the admin lists:
// managers get their business name and package count, customers get their booking count
const presentUsers = async (users: Awaited<ReturnType<typeof findUsers>>) => {
  const managerIds = users.filter((user) => user.role === "manager").map((user) => user._id);
  const customerIds = users.filter((user) => user.role === "customer").map((user) => user._id);

  const [profiles, packageCounts, bookingCounts] = await Promise.all([
    ManagerProfile.find({ user: { $in: managerIds } }).select("user businessName").lean(),
    countPerPerson(
      Package.aggregate([{ $match: { manager: { $in: managerIds }, deletedAt: null } }, { $group: { _id: "$manager", count: { $sum: 1 } } }]),
    ),
    countPerPerson(Booking.aggregate([{ $match: { customer: { $in: customerIds } } }, { $group: { _id: "$customer", count: { $sum: 1 } } }])),
  ]);
  const businessNames = new Map(profiles.map((profile) => [String(profile.user), profile.businessName]));

  return users.map((user) => {
    const id = String(user._id);

    return {
      id,
      name: user.name,
      email: user.email,
      image: user.image,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt,
      ...(user.role === "manager"
        ? { businessName: businessNames.get(id), packageCount: packageCounts.get(id) ?? 0 }
        : { bookingCount: bookingCounts.get(id) ?? 0 }),
    };
  });
};

// Managers and customers, newest first. Admins are never in this list.
export const listUsers = async (query: ListUsersQuery) => {
  const filter: QueryFilter<unknown> = { role: query.role === "all" ? { $in: ["customer", "manager"] } : query.role };

  if (query.status !== "all") {
    filter.status = query.status;
  }
  if (query.search) {
    const text = { $regex: escapeRegex(query.search), $options: "i" };
    filter.$or = [{ name: text }, { email: text }];
  }

  const [users, total] = await Promise.all([findUsers(filter, (query.page - 1) * query.limit, query.limit), User.countDocuments(filter)]);

  return {
    items: await presentUsers(users),
    meta: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) },
  };
};

// One person as a list row (the reply after a change)
const getRow = async (userId: Types.ObjectId) => (await presentUsers(await findUsers({ _id: userId }, 0, 1)))[0];

// One manager with their business profile, for the admin's details page
// One customer for the admin's details page
export const getCustomer = async (userId: string) => {
  const user = isObjectId(userId) ? await User.findOne({ _id: userId, role: "customer" }).select(`${userFields} phone`).lean() : null;

  if (!user) {
    throw new AppError("Customer not found", 404);
  }

  const [row] = await presentUsers([user]);
  return { ...row, phone: user.phone ?? null };
};

export const getManager = async (userId: string) => {
  const user = isObjectId(userId) ? await User.findOne({ _id: userId, role: "manager" }).select(`${userFields} phone`).lean() : null;
  if (!user) {
    throw new AppError("Manager not found", 404);
  }

  const [[row], profile] = await Promise.all([
    presentUsers([user]),
    ManagerProfile.findOne({ user: user._id }).select("description phone address image").lean(),
  ]);

  return {
    ...row,
    phone: user.phone ?? null,
    business: {
      description: profile?.description ?? null,
      phone: profile?.phone ?? null,
      address: profile?.address ?? null,
      image: profile?.image ?? null,
    },
  };
};

// Suspend or activate. Admins cannot be changed here, and nobody can change themselves.
export const changeUserStatus = async (adminId: string, userId: string, status: "active" | "suspended") => {
  const user = isObjectId(userId) ? await User.findById(userId).select("role").lean() : null;

  if (!user) {
    throw new AppError("User not found", 404);
  }
  if (userId === adminId) {
    throw new AppError("You cannot change your own account", 409);
  }
  if (user.role === "admin") {
    throw new AppError("An admin account cannot be changed", 409);
  }

  // Only this one field is written: the rest of the document belongs to Better Auth
  await User.updateOne({ _id: user._id }, { $set: { status } });

  // A suspended caterer must not keep taking bookings, so their published packages are hidden.
  // Activating does not publish them again: the admin restores each one.
  if (status === "suspended" && user.role === "manager") {
    await Package.updateMany({ manager: user._id, status: "published", deletedAt: null }, { $set: { status: "hidden_by_admin" } });
  }

  return getRow(user._id);
};

// A booking the person still has to deal with as a customer: not finished yet, or finished but not paid
const hasUnfinishedBooking = (customerId: Types.ObjectId) =>
  Booking.exists({
    customer: customerId,
    $or: [{ status: { $in: activeBookingStatuses } }, { status: "completed", paymentStatus: { $nin: ["paid", "refunded"] } }],
  });

// Turns a customer into a manager or an admin. Only customers can be promoted.
const promote = async (user: { _id: Types.ObjectId; name: string; role?: string }, role: "manager" | "admin") => {
  if (user.role === "admin") {
    throw new AppError("An admin account cannot be changed", 409);
  }
  if (user.role === "manager") {
    throw new AppError(role === "manager" ? "This person is already a catering manager" : "A catering manager cannot be made an admin", 409);
  }
  // Managers and admins cannot open the customer pages, so an unfinished booking could never be cancelled or paid
  if (await hasUnfinishedBooking(user._id)) {
    throw new AppError(`This person has a booking that is not finished or not paid yet. Make them a ${role} after that.`, 409);
  }
  if (role === "manager") {
    // The profile first, so there is never a manager without one. An existing profile is left as it is.
    await ManagerProfile.updateOne({ user: user._id }, { $setOnInsert: { businessName: user.name } }, { upsert: true });
  }
  await User.updateOne({ _id: user._id }, { $set: { role } });
  return getRow(user._id);
};

// Turns an existing customer, found by email, into a catering manager
export const makeManager = async (email: string) => {
  const user = await User.findOne({ email }).select("name role").lean();
  if (!user) {
    throw new AppError("No account uses this email. Ask the person to register first.", 404);
  }
  return promote(user, "manager");
};

// Promotes the customer in the list. Nobody can change their own role.
export const changeUserRole = async (adminId: string, userId: string, role: "manager" | "admin") => {
  const user = isObjectId(userId) ? await User.findById(userId).select("name role").lean() : null;
  if (!user) {
    throw new AppError("User not found", 404);
  }
  if (userId === adminId) {
    throw new AppError("You cannot change your own account", 409);
  }
  return promote(user, role);
};
