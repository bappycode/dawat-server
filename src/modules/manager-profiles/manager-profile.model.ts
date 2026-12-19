import { model, Schema, type Types } from "mongoose";

type ManagerProfileFields = {
  user: Types.ObjectId; // the manager's Better Auth user
  businessName: string;
  description?: string;
  phone?: string;
  address?: string;
  image?: string;
};

// The public "business card" of a catering manager. One profile per manager.
const managerProfileSchema = new Schema<ManagerProfileFields>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    businessName: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
    image: String,
  },
  { timestamps: true, versionKey: false },
);

export const ManagerProfile = model<ManagerProfileFields>("ManagerProfile", managerProfileSchema);
