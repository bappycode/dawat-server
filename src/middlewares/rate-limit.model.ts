import { model, Schema } from "mongoose";

export type RateLimitFields = {
  _id: string; // "<what>:<visitor's IP>:<minute number>", so each visitor gets a new counter every minute
  count: number;
  expiresAt: Date;
};

const rateLimitSchema = new Schema<RateLimitFields>(
  {
    _id: String,
    count: { type: Number, required: true },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false },
);

// A TTL index: MongoDB deletes each counter by itself once expiresAt has passed
rateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RateLimit = model<RateLimitFields>("RateLimit", rateLimitSchema);
