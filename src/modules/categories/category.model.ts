import { model, Schema } from "mongoose";

type CategoryFields = {
  name: string;
  slug: string; // used in URLs and filters: /packages?category=wedding
  description?: string;
  image?: string;
  isActive: boolean;
};

const categorySchema = new Schema<CategoryFields>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true },
    image: String,
    isActive: { type: Boolean, default: true }, // inactive categories (and their packages) are hidden from the public
  },
  { timestamps: true, versionKey: false },
);

export const Category = model<CategoryFields>("Category", categorySchema);
