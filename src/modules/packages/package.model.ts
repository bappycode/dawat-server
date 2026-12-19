import { model, Schema, type Types } from "mongoose";

export const menuItemCategories = ["appetizer", "main_course", "side", "dessert", "beverage", "other"] as const;
export const packageStatuses = ["published", "unpublished", "hidden_by_admin"] as const;

export type MenuItemCategory = (typeof menuItemCategories)[number];
export type PackageStatus = (typeof packageStatuses)[number];

type MenuItem = {
  name: string;
  description?: string;
  category: MenuItemCategory;
  image?: string;
};

type PackageFields = {
  manager: Types.ObjectId; // the catering manager who owns it
  category: Types.ObjectId;
  name: string;
  shortDescription: string; // shown on the cards
  description: string; // shown on the details page
  images: string[]; // the first one is the cover
  pricePerPerson: number; // whole BDT
  minGuests: number;
  menuItems: MenuItem[];
  additionalInfo?: string;
  status: PackageStatus;
  isFeatured: boolean;
  deletedAt: Date | null; // soft delete: the document stays, so booking history stays intact
  createdAt?: Date; // both are added by Mongoose (timestamps: true)
  updatedAt?: Date;
};

const wholeNumber = {
  validator: Number.isInteger,
  message: "{PATH} must be a whole number",
};

// Menu items live inside the package. They have no collection, no page and no id of their own.
const menuItemSchema = new Schema<MenuItem>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    category: { type: String, enum: menuItemCategories, required: true },
    image: String,
  },
  { _id: false },
);

const packageSchema = new Schema<PackageFields>(
  {
    manager: { type: Schema.Types.ObjectId, ref: "User", required: true },
    category: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    name: { type: String, required: true, trim: true },
    shortDescription: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, trim: true },
    images: { type: [String], default: [] },
    pricePerPerson: { type: Number, required: true, min: 1, validate: wholeNumber },
    minGuests: { type: Number, required: true, min: 1, validate: wholeNumber },
    menuItems: { type: [menuItemSchema], default: [] },
    additionalInfo: { type: String, trim: true },
    // A new package is not public until its manager publishes it
    status: { type: String, enum: packageStatuses, default: "unpublished" },
    isFeatured: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

// "business" is not stored on the package. It is looked up from the manager's profile
// when we ask for it with .populate("business").
packageSchema.virtual("business", {
  ref: "ManagerProfile",
  localField: "manager",
  foreignField: "user",
  justOne: true,
});

packageSchema.index({ status: 1, category: 1, pricePerPerson: 1 }); // the public list and its filters
packageSchema.index({ manager: 1, deletedAt: 1 }); // a manager's own packages

export const Package = model<PackageFields>("Package", packageSchema);
