import type { QueryFilter, SortOrder, Types } from "mongoose";
import { Category } from "../categories/category.model.js";
import { AppError } from "../../utils/app-error.js";
import { escapeRegex } from "../../utils/escape-regex.js";
import { isObjectId } from "../../utils/object-id.js";
import { ManagerProfile } from "../manager-profiles/manager-profile.model.js";
import type { ListPackagesQuery } from "./packages.validation.js";
import { publicPackageFilter } from "./package-visibility.js";
import { Package } from "./package.model.js";

// _id comes last in every sort, so two packages with the same price or time never swap places between pages
const sortOptions: Record<ListPackagesQuery["sort"], Record<string, SortOrder>> = {
  newest: { createdAt: -1, _id: -1 },
  featured: { isFeatured: -1, createdAt: -1, _id: -1 }, // the home page: featured first, then the newest
  price_asc: { pricePerPerson: 1, _id: 1 },
  price_desc: { pricePerPerson: -1, _id: -1 },
};

type PackageFilter = QueryFilter<{ category: Types.ObjectId; pricePerPerson: number }>;

// The packages the public can see, filtered, sorted and cut into a page by the database
export const listPackages = async (query: ListPackagesQuery) => {
  // Only active categories are public. If a slug was asked for, only that one.
  // An unknown slug matches nothing, so the list is simply empty.
  const categories = await Category.find({ isActive: true, ...(query.category ? { slug: query.category } : {}) }).select("_id");

  const filter: PackageFilter = { ...publicPackageFilter, category: { $in: categories.map((category) => category._id) } };

  if (query.q) {
    const search = { $regex: escapeRegex(query.q), $options: "i" }; // "i" = ignore upper and lower case
    filter.$or = [{ name: search }, { shortDescription: search }];
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.pricePerPerson = {
      ...(query.minPrice !== undefined && { $gte: query.minPrice }),
      ...(query.maxPrice !== undefined && { $lte: query.maxPrice }),
    };
  }

  const [packages, total] = await Promise.all([
    Package.find(filter)
      .sort(sortOptions[query.sort])
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .select("name shortDescription images pricePerPerson minGuests category manager")
      .populate<{ category: { _id: Types.ObjectId; name: string; slug: string } }>("category", "name slug")
      .populate<{ business: { businessName: string } | null }>({ path: "business", select: "businessName", model: ManagerProfile })
      .lean(),
    Package.countDocuments(filter),
  ]);

  return {
    items: packages.map((item) => ({
      id: String(item._id),
      name: item.name,
      shortDescription: item.shortDescription,
      coverImage: item.images[0] ?? null,
      pricePerPerson: item.pricePerPerson,
      minGuests: item.minGuests,
      category: { id: String(item.category._id), name: item.category.name, slug: item.category.slug },
      business: { name: item.business?.businessName ?? "Catering partner" },
    })),
    meta: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) },
  };
};

// One package with everything the details page needs.
// A made-up id, an unpublished, hidden or deleted package and a package in an inactive category
// all give the SAME 404, so nobody can find out which hidden packages exist.
export const getPackageDetails = async (id: string) => {
  if (!isObjectId(id)) {
    throw new AppError("Package not found", 404);
  }

  const item = await Package.findOne({ _id: id, ...publicPackageFilter })
    .select("name shortDescription description images pricePerPerson minGuests additionalInfo menuItems category manager createdAt")
    .populate<{ category: { _id: Types.ObjectId; name: string; slug: string; isActive: boolean } }>("category", "name slug isActive")
    .populate<{ business: { businessName: string; description?: string; address?: string; image?: string } | null }>({
      path: "business",
      select: "businessName description address image", // no phone: it stays private
      model: ManagerProfile,
    })
    .lean();

  if (!item || !item.category.isActive) {
    throw new AppError("Package not found", 404);
  }

  return {
    id: String(item._id),
    name: item.name,
    shortDescription: item.shortDescription,
    description: item.description,
    images: item.images,
    pricePerPerson: item.pricePerPerson,
    minGuests: item.minGuests,
    additionalInfo: item.additionalInfo,
    category: { id: String(item.category._id), name: item.category.name, slug: item.category.slug },
    menuItems: item.menuItems.map(({ name, description, category, image }) => ({ name, description, category, image })),
    business: {
      name: item.business?.businessName ?? "Catering partner",
      description: item.business?.description,
      address: item.business?.address,
      image: item.business?.image,
    },
    createdAt: item.createdAt,
  };
};
