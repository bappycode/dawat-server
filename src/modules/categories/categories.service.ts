import type { Types } from "mongoose";
import { publicPackageFilter } from "../packages/package-visibility.js";
import { Package } from "../packages/package.model.js";
import { Category } from "./category.model.js";

// Active categories, A to Z, each with the number of packages the public can see in it
export const listCategories = async () => {
  const [categories, counts] = await Promise.all([
    Category.find({ isActive: true }).sort({ name: 1 }).lean(),
    Package.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: publicPackageFilter },
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]),
  ]);

  const countByCategory = new Map(counts.map((item) => [String(item._id), item.count]));

  return categories.map((category) => ({
    id: String(category._id),
    name: category.name,
    slug: category.slug,
    description: category.description,
    image: category.image,
    packageCount: countByCategory.get(String(category._id)) ?? 0,
  }));
};
