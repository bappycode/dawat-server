import { type PipelineStage, Types } from "mongoose";
import type { Viewer } from "../bookings/booking.presenter.js";
import { Booking } from "../bookings/booking.model.js";
import { ManagerProfile } from "../manager-profiles/manager-profile.model.js";
import { Package } from "../packages/package.model.js";
import { publicPackageFilter } from "../packages/package-visibility.js";
import { Transaction } from "../payments/transaction.model.js";
import { User } from "../users/user.model.js";

const monthsShown = 6;
const dhakaOffsetInMs = 6 * 60 * 60 * 1000; // UTC+6, no summer time

// The last six months as "2026-07" ... "2026-12", in Bangladesh time
const lastMonths = () => {
  const now = new Date(Date.now() + dhakaOffsetInMs);

  return Array.from({ length: monthsShown }, (_, index) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (monthsShown - 1 - index), 1)).toISOString().slice(0, 7),
  );
};

// A customer counts their own documents, a manager theirs, the admin everyone's.
// Aggregation does not turn text into ObjectIds by itself, so we do it here.
const ownedBy = ({ id, role }: Viewer) => (role === "admin" ? {} : { [role]: new Types.ObjectId(id) });

// Money actually received: paid transactions only, added up per month
const paidByMonth = async (match: object) => {
  const rows = await Transaction.aggregate<{ _id: string; total: number; count: number }>([
    { $match: { ...match, status: "paid" } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m", date: "$paidAt", timezone: "Asia/Dhaka" } },
        total: { $sum: "$amount" },
        count: { $sum: 1 },
      },
    },
  ]);
  const totals = new Map(rows.map((row) => [row._id, row.total]));

  return {
    total: rows.reduce((sum, row) => sum + row.total, 0), // all time
    count: rows.reduce((sum, row) => sum + row.count, 0), // how many successful payments, all time
    months: lastMonths().map((month) => ({ month, total: totals.get(month) ?? 0 })), // empty months show as 0
  };
};

// Groups the bookings by one field and returns the five biggest groups
const topFive = (groupBy: string, match: object): PipelineStage[] => [
  { $match: match },
  { $group: { _id: `$${groupBy}`, name: { $last: "$packageSnapshot.name" }, count: { $sum: 1 } } },
  { $sort: { count: -1, _id: 1 } },
  { $limit: 5 },
];

type Group = { _id: Types.ObjectId; name: string; count: number };

const popularPackages = async (match: object) => {
  const groups = await Booking.aggregate<Group>(topFive("package", match));
  return groups.map((group) => ({ name: group.name, count: group.count }));
};

const bookingsPerManager = async () => {
  const groups = await Booking.aggregate<Group>(topFive("manager", {}));
  const profiles = await ManagerProfile.find({ user: { $in: groups.map((group) => group._id) } }).select("user businessName").lean();
  const names = new Map(profiles.map((profile) => [String(profile.user), profile.businessName]));

  return groups.map((group) => ({ name: names.get(String(group._id)) ?? "Catering partner", count: group.count }));
};

const countPeople = async () => {
  const rows = await User.aggregate<{ _id: string; count: number }>([{ $group: { _id: "$role", count: { $sum: 1 } } }]);
  const counts = new Map(rows.map((row) => [row._id, row.count]));

  return { customers: counts.get("customer") ?? 0, managers: counts.get("manager") ?? 0 };
};

// A manager counts their own packages (drafts too), the admin counts the platform's
const countPackages = async (viewer: Viewer) => {
  const mine = viewer.role === "manager" ? { manager: viewer.id } : {};
  const [total, published] = await Promise.all([
    Package.countDocuments({ ...mine, deletedAt: null }),
    Package.countDocuments({ ...mine, ...publicPackageFilter }),
  ]);

  return { total, published };
};

// Everything one dashboard overview needs, already limited to what this person may see
export const getOverview = async (viewer: Viewer) => {
  const match = ownedBy(viewer);

  const [statusRows, awaitingPayment, money] = await Promise.all([
    Booking.aggregate<{ _id: string; count: number }>([{ $match: match }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
    Booking.countDocuments({ ...match, status: "completed", paymentStatus: { $ne: "paid" } }),
    paidByMonth(match),
  ]);

  const overview = {
    bookings: {
      total: statusRows.reduce((sum, row) => sum + row.count, 0),
      byStatus: Object.fromEntries(statusRows.map((row) => [row._id, row.count])),
    },
    awaitingPayment,
    money,
  };

  if (viewer.role === "customer") return overview;

  const [packages, popular] = await Promise.all([countPackages(viewer), popularPackages(match)]);

  if (viewer.role === "manager") return { ...overview, packages, popularPackages: popular };

  const [people, perManager] = await Promise.all([countPeople(), bookingsPerManager()]);

  return { ...overview, packages, popularPackages: popular, people, bookingsPerManager: perManager };
};
