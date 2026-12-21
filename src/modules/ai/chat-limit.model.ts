import { model, Schema } from "mongoose";

export type ChatLimitFields = {
  _id: string; // "<visitor's IP>:<minute number>", so each visitor gets a new counter every minute
  count: number;
  expiresAt: Date;
};

const chatLimitSchema = new Schema<ChatLimitFields>(
  {
    _id: String,
    count: { type: Number, required: true },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false },
);

// A TTL index: MongoDB deletes each counter by itself once expiresAt has passed
chatLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const ChatLimit = model<ChatLimitFields>("ChatLimit", chatLimitSchema);
