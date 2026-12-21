import type { Types } from "mongoose";
import { AppError } from "../../utils/app-error.js";
import { escapeRegex } from "../../utils/escape-regex.js";
import { isObjectId } from "../../utils/object-id.js";
import { Package } from "../packages/package.model.js";
import type { CreateCategoryBody, UpdateCategoryBody } from "./categories.validation.js";
import { Category } from "./category.model.js";

type CategoryRecord = {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  isActive: boolean;
};

const toRow = (category: CategoryRecord, packageCount: number) => ({
  id: String(category._id),
  name: category.name,
  slug: category.slug,
  description: category.description,
  image: category.image,
  isActive: category.isActive,
  packageCount,
});

// Every package that still exists, published or not: these are what block a delete
const countPackages = (categoryId: Types.ObjectId) => Package.countDocuments({ category: categoryId, deletedAt: null });

// "Iftar & Sehri" becomes "iftar-sehri"
const toSlug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// "Wedding" and "wedding" are the same name (the database index alone would allow both)
const assertNameIsFree = async (name: string, ownId?: Types.ObjectId) => {
  const taken = await Category.exists({
    name: { $regex: `^${escapeRegex(name)}$`, $options: "i" },
    ...(ownId ? { _id: { $ne: ownId } } : {}),
  });

  if (taken) {
    throw new AppError("A category with this name already exists", 409);
  }
};

const findCategory = async (id: string) => {
  const category = isObjectId(id) ? await Category.findById(id).lean<CategoryRecord>() : null;

  if (!category) {
    throw new AppError("Category not found", 404);
  }
  return category;
};

// All categories, also the switched-off ones, A to Z
export const listAllCategories = async () => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ name: 1 }).lean<CategoryRecord[]>(),
    Package.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { deletedAt: null } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]),
  ]);
  const countByCategory = new Map(counts.map((item) => [String(item._id), item.count]));

  return categories.map((category) => toRow(category, countByCategory.get(String(category._id)) ?? 0));
};

export const createCategory = async (input: CreateCategoryBody) => {
  await assertNameIsFree(input.name);

  const slug = toSlug(input.name);

  // A renamed category keeps its old slug, so a new name can clash with it
  if (await Category.exists({ slug })) {
    throw new AppError(`Another category already uses the address "${slug}". Choose a different name.`, 409);
  }

  const created = await Category.create({
    name: input.name,
    slug,
    description: input.description || undefined,
    image: input.image || undefined,
    isActive: input.isActive,
  });

  return toRow(created.toObject<CategoryRecord>(), 0);
};

// The slug is never changed, so links and filters that use it keep working after a rename
export const updateCategory = async (id: string, input: UpdateCategoryBody) => {
  const category = await findCategory(id);

  if (input.name) {
    await assertNameIsFree(input.name, category._id);
  }

  const set: Record<string, unknown> = {};
  const unset: Record<string, 1> = {};

  for (const [field, value] of Object.entries(input)) {
    if (value === "") unset[field] = 1;
    else if (value !== undefined) set[field] = value;
  }

  const updated = await Category.findByIdAndUpdate(
    category._id,
    { $set: set, $unset: unset },
    { returnDocument: "after", runValidators: true },
  ).lean<CategoryRecord>();

  if (!updated) {
    throw new AppError("Category not found", 404); // deleted a moment ago
  }

  return toRow(updated, await countPackages(updated._id));
};

export const deleteCategory = async (id: string) => {
  const category = await findCategory(id);

  if ((await countPackages(category._id)) > 0) {
    throw new AppError("Packages are using this category. Deactivate it instead.", 409);
  }

  await Category.deleteOne({ _id: category._id });
};
