import { type QueryFilter, Types } from "mongoose";
import { Category } from "../categories/category.model.js";
import { activeBookingStatuses, Booking } from "../bookings/booking.model.js";
import { ManagerProfile } from "../manager-profiles/manager-profile.model.js";
import { AppError } from "../../utils/app-error.js";
import { escapeRegex } from "../../utils/escape-regex.js";
import { isObjectId } from "../../utils/object-id.js";
import type { CreatePackageBody, UpdatePackageBody } from "./manager-packages.validation.js";
import { type MenuItemCategory, Package, type PackageStatus } from "./package.model.js";
import type { ListMyPackagesQuery } from "./packages.validation.js";

type Editor = { id: string; role?: string };

type CategoryRef = { _id: Types.ObjectId; name: string } | null;
type OwnPackageFilter = QueryFilter<{ manager: Types.ObjectId; deletedAt: Date | null; status: PackageStatus; name: string }>;

// The fields of a stored package that the edit form needs
type PackageRecord = {
  _id: unknown;
  name: string;
  shortDescription: string;
  description: string;
  category: unknown;
  images: string[];
  pricePerPerson: number;
  minGuests: number;
  menuItems: { name: string; description?: string; category: MenuItemCategory; image?: string }[];
  additionalInfo?: string;
  status: PackageStatus;
};

// Every query below starts from this filter. It is what makes a package "mine":
// the owner is the signed-in manager (from the token), and deleted packages do not exist.
// Someone else's package, a deleted one and a made-up id all look the same: not found.
const ownPackages = (managerId: string): OwnPackageFilter => ({
  manager: new Types.ObjectId(managerId),
  deletedAt: null,
});

// The same, for reading and editing: an admin may open any package that is not deleted
const editablePackages = (user: Editor): OwnPackageFilter => (user.role === "admin" ? { deletedAt: null } : ownPackages(user.id));

// One package, shaped for the edit form. Create, edit and read-one all answer with this.
const toManagerPackage = (item: PackageRecord) => ({
  id: String(item._id),
  name: item.name,
  shortDescription: item.shortDescription,
  description: item.description,
  categoryId: String(item.category),
  images: item.images,
  pricePerPerson: item.pricePerPerson,
  minGuests: item.minGuests,
  menuItems: item.menuItems.map((menuItem) => ({
    name: menuItem.name,
    description: menuItem.description,
    category: menuItem.category,
    image: menuItem.image,
  })),
  additionalInfo: item.additionalInfo,
  status: item.status,
});

// One row of the manager's list. The status endpoint answers with the same shape.
export type ListRecord = {
  _id: unknown;
  name: string;
  images: string[];
  pricePerPerson: number;
  minGuests: number;
  status: PackageStatus;
  category: CategoryRef;
  createdAt?: Date;
  updatedAt?: Date;
};

export const toListItem = (item: ListRecord) => ({
  id: String(item._id),
  name: item.name,
  coverImage: item.images[0] ?? null,
  pricePerPerson: item.pricePerPerson,
  minGuests: item.minGuests,
  status: item.status,
  category: item.category ? { id: String(item.category._id), name: item.category.name } : null,
  createdAt: item.createdAt,
  updatedAt: item.updatedAt,
});

// A package can only be put in a category that exists and is switched on
const assertActiveCategory = async (categoryId: string) => {
  const category = await Category.exists({ _id: categoryId, isActive: true });

  if (!category) {
    throw new AppError("Validation failed", 400, [{ field: "categoryId", message: "Choose an active category" }]);
  }
};

// The manager's own packages (any status), newest first, one page at a time
export const listMyPackages = async (managerId: string, query: ListMyPackagesQuery) => {
  const filter = ownPackages(managerId);

  if (query.status !== "all") {
    filter.status = query.status;
  }
  if (query.q) {
    filter.name = { $regex: escapeRegex(query.q), $options: "i" };
  }

  const [packages, total] = await Promise.all([
    Package.find(filter)
      .sort({ createdAt: -1, _id: -1 }) // _id last, so pages never repeat or skip a package
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .select("name images pricePerPerson minGuests status category createdAt updatedAt")
      .populate<{ category: CategoryRef }>("category", "name")
      .lean(),
    Package.countDocuments(filter),
  ]);

  return {
    items: packages.map(toListItem),
    meta: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) },
  };
};

// One package with every field the edit form needs
export const getMyPackage = async (user: Editor, id: string) => {
  if (!isObjectId(id)) {
    throw new AppError("Package not found", 404);
  }

  const item = await Package.findOne({ _id: id, ...editablePackages(user) }).lean();

  if (!item) {
    throw new AppError("Package not found", 404);
  }

  return toManagerPackage(item);
};

export const createPackage = async (managerId: string, input: CreatePackageBody) => {
  // The public package page shows the business name, so a profile must exist first
  const hasProfile = await ManagerProfile.exists({ user: managerId });
  if (!hasProfile) {
    throw new AppError("Complete your business profile first", 409);
  }

  await assertActiveCategory(input.categoryId);

  // The owner is the token's user. isFeatured and deletedAt keep their safe defaults.
  const { categoryId, ...fields } = input;
  const created = await Package.create({
    ...fields,
    category: new Types.ObjectId(categoryId),
    manager: new Types.ObjectId(managerId),
  });

  return toManagerPackage(created.toObject());
};

// Edit replaces the whole form: every field below is written, and a cleared "additional info" is removed.
// The status is NOT touched here (the status endpoint changes it), so a package an admin hid stays hidden.
export const updatePackage = async (user: Editor, id: string, input: UpdatePackageBody) => {
  if (!isObjectId(id)) {
    throw new AppError("Package not found", 404);
  }

  const current = await Package.findOne({ _id: id, ...editablePackages(user) }).select("category").lean();
  if (!current) {
    throw new AppError("Package not found", 404);
  }

  // Only check the category when the manager changes it. A package whose category was switched off
  // can still have its other details edited.
  if (String(current.category) !== input.categoryId) {
    await assertActiveCategory(input.categoryId);
  }

  const { categoryId, additionalInfo, ...fields } = input;

  const updated = await Package.findOneAndUpdate(
    { _id: id, ...editablePackages(user) },
    {
      $set: { ...fields, category: new Types.ObjectId(categoryId), ...(additionalInfo !== undefined && { additionalInfo }) },
      ...(additionalInfo === undefined && { $unset: { additionalInfo: 1 } }),
    },
    { returnDocument: "after", runValidators: true, lean: true },
  );

  // Only possible if the package was deleted a moment ago
  if (!updated) {
    throw new AppError("Package not found", 404);
  }

  return toManagerPackage(updated);
};

// Publish or unpublish one of the manager's own packages
export const changeMyPackageStatus = async (managerId: string, id: string, status: "published" | "unpublished") => {
  if (!isObjectId(id)) {
    throw new AppError("Package not found", 404);
  }

  const current = await Package.findOne({ _id: id, ...ownPackages(managerId) })
    .select("status category")
    .populate<{ category: { isActive?: boolean } | null }>("category", "isActive")
    .lean();

  if (!current) {
    throw new AppError("Package not found", 404);
  }

  // An admin hid this package. The manager must not be able to undo that, in either direction.
  if (current.status === "hidden_by_admin") {
    throw new AppError("This package was hidden by an admin", 409);
  }

  // Nothing public can sit in a category that is switched off. (Unpublishing is always fine.)
  if (status === "published" && !current.category?.isActive) {
    throw new AppError("Category is not active", 409);
  }

  // The filter repeats the hidden check, so an admin hiding it a moment ago cannot be overwritten.
  const updated = await Package.findOneAndUpdate(
    { _id: id, ...ownPackages(managerId), status: { $ne: "hidden_by_admin" } },
    { $set: { status } },
    { returnDocument: "after", lean: true },
  ).populate<{ category: CategoryRef }>("category", "name");

  if (!updated) {
    throw new AppError("Package not found", 404);
  }

  return toListItem(updated);
};

// Soft delete: the package stays in the database (so booking history stays intact) but nobody sees it.
// The filter has deletedAt: null, so deleting the same package twice is a 404 the second time.
// A package with bookings that are still open cannot be deleted (409). Unpublishing it is still allowed.
export const deleteMyPackage = async (managerId: string, id: string) => {
  if (!isObjectId(id)) {
    throw new AppError("Package not found", 404);
  }

  // Check ownership first, so someone else's package is a 404 and never reveals its bookings
  const owned = await Package.exists({ _id: id, ...ownPackages(managerId) });
  if (!owned) {
    throw new AppError("Package not found", 404);
  }

  const activeBookings = await Booking.countDocuments({ package: id, status: { $in: activeBookingStatuses } });
  if (activeBookings > 0) {
    throw new AppError(
      `This package has ${activeBookings} active ${activeBookings === 1 ? "booking" : "bookings"}. Finish or reject them first, or unpublish the package instead.`,
      409,
    );
  }

  const result =await Package.updateOne({ _id: id, ...ownPackages(managerId) }, { $set: { deletedAt: new Date() } });

  if (result.matchedCount === 0) {
    throw new AppError("Package not found", 404);
  }
};
