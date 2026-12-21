import type { Types } from "mongoose";
import { Category } from "../categories/category.model.js";
import { ManagerProfile } from "../manager-profiles/manager-profile.model.js";
import { publicPackageFilter } from "../packages/package-visibility.js";
import { Package } from "../packages/package.model.js";
import { buildCards, type CatalogPackage } from "./ai.cards.js";
import { buildInstructions } from "./ai.prompt.js";
import type { ChatMessage } from "./ai.validation.js";
import { askGemini } from "./gemini.js";

const catalogLimit = 50;

// The packages the public can see right now: the only ones the assistant gets to know
const loadCatalog = async (): Promise<CatalogPackage[]> => {
  const categories = await Category.find({ isActive: true }).select("_id");

  const packages = await Package.find({ ...publicPackageFilter, category: { $in: categories.map((category) => category._id) } })
    .sort({ createdAt: -1, _id: -1 })
    .limit(catalogLimit)
    .select("name shortDescription images pricePerPerson minGuests menuItems.name category manager")
    .populate<{ category: { _id: Types.ObjectId; name: string } }>("category", "name")
    .populate<{ business: { businessName: string } | null }>({ path: "business", select: "businessName", model: ManagerProfile })
    .lean();

  return packages.map((item) => ({
    id: String(item._id),
    name: item.name,
    shortDescription: item.shortDescription,
    coverImage: item.images[0] ?? null,
    pricePerPerson: item.pricePerPerson,
    minGuests: item.minGuests,
    categoryName: item.category.name,
    businessName: item.business?.businessName ?? "Catering partner",
    menu: item.menuItems.map((menuItem) => menuItem.name),
  }));
};

export const chat = async (messages: ChatMessage[]) => {
  const catalog = await loadCatalog();
  const answer = await askGemini(buildInstructions(catalog), messages);

  return { reply: answer.reply, packages: buildCards(catalog, answer.packageIds, answer.guests) };
};
