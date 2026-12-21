import { model, Schema } from "mongoose";

export type ContactMessageFields = {
  name: string;
  email: string;
  message: string;
  createdAt?: Date;
  updatedAt?: Date;
};

const contactMessageSchema = new Schema<ContactMessageFields>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    message: { type: String, required: true },
  },
  { timestamps: true, versionKey: false },
);

export const ContactMessage = model<ContactMessageFields>("ContactMessage", contactMessageSchema);
