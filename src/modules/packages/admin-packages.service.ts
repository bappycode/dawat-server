import { type QueryFilter, Types } from "mongoose";
import { AppError } from "../../utils/app-error.js";
import { escapeRegex } from "../../utils/escape-regex.js";
import { isObjectId } from "../../utils/object-id.js";
import { ManagerProfile } from "../manager-profiles/manager-profile.model.js";
import { User } from "../users/user.model.js";
import { type ListRecord, toListItem } from "./manager-packages.service.js";
import { Package } from "./package.model.js";
import type { ListMyPackagesQuery } from "./packages.validation.js";

type AdminRecord = ListRecord & { manager: Types.ObjectId };

const listFields = "name images pricePerPerson minGuests status category manager createdAt updatedAt";

// The admin also needs to know WHOSE package each one is: the business and the person
const presentForAdmin = async (packages: AdminRecord[]) => {
  const managerIds = packages.map((item) => item.manager);
  const [profiles, managers] = await Promise.all([
    ManagerProfile.find({ user: { $in: managerIds } }).select("user businessName").lean(),
    User.find({ _id: { $in: managerIds } }).select("name").lean(),
  ]);
  const businessNames = new Map(profiles.map((profile) => [String(profile.user), profile.businessName]));
  const managerNames = new Map(managers.map((manager) => [String(manager._id), manager.name]));

  return packages.map((item) => ({
    ...toListItem(item),
    businessName: businessNames.get(String(item.manager)) ?? "Catering partner",
    managerName: managerNames.get(String(item.manager)) ?? "Manager",
  }));
};

// Every manager's packages (any status, not the deleted ones), newest first, one page at a time
export const listAllPackages = async (query: ListMyPackagesQuery) => {
  const filter: QueryFilter<unknown> = { deletedAt: null };

  if (query.status !== "all") {
    filter.status = query.status;
  }
  if (query.manager) {
    filter.manager = new Types.ObjectId(query.manager);
  }
  if (query.q) {
    filter.name = { $regex: escapeRegex(query.q), $options: "i" };
  }

  const [packages, total] = await Promise.all([
    Package.find(filter)
      .sort({ createdAt: -1, _id: -1 }) // _id last, so pages never repeat or skip a package
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .select(listFields)
      .populate<{ category: ListRecord["category"] }>("category", "name")
      .lean<AdminRecord[]>(),
    Package.countDocuments(filter),
  ]);

  return {
    items: await presentForAdmin(packages),
    meta: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) },
  };
};

// Hide a package from the public, or restore it. Restoring never publishes:
// the package goes back to "unpublished" and its manager decides when to publish it again.
// What the admin's details page needs on top of the edit form's fields
export const getPackageOwner = async (packageId: string) => {
  const item = await Package.findById(packageId)
    .select("manager category")
    .populate<{ category: { name: string } | null }>("category", "name")
    .lean();
  const profile = item && (await ManagerProfile.findOne({ user: item.manager }).select("businessName").lean());

  return {
    managerId: item ? String(item.manager) : null,
    businessName: profile?.businessName ?? null,
    categoryName: item?.category?.name ?? null,
  };
};

export const setPackageHidden = async (id: string, hidden: boolean) => {
  const current = isObjectId(id) ? await Package.findOne({ _id: id, deletedAt: null }).select("status").lean() : null;

  if (!current) {
    throw new AppError("Package not found", 404);
  }
  if (!hidden && current.status !== "hidden_by_admin") {
    throw new AppError("This package is not hidden", 409);
  }

  const updated = await Package.findOneAndUpdate(
    { _id: id, deletedAt: null },
    { $set: { status: hidden ? "hidden_by_admin" : "unpublished" } },
    { returnDocument: "after" },
  )
    .select(listFields)
    .populate<{ category: ListRecord["category"] }>("category", "name")
    .lean<AdminRecord>();

  if (!updated) {
    throw new AppError("Package not found", 404); // deleted a moment ago
  }

  return (await presentForAdmin([updated]))[0];
};
