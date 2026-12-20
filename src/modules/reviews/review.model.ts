import { model, Schema, type Types } from "mongoose";

export type ReviewFields = {
  booking: Types.ObjectId;
  package: Types.ObjectId; // copied from the booking, so a package's reviews are one simple query
  customer: Types.ObjectId;
  rating: number; // 1 to 5 stars
  comment?: string;
  createdAt?: Date;
  updatedAt?: Date;
};

const reviewSchema = new Schema<ReviewFields>(
  {
    booking: { type: Schema.Types.ObjectId, ref: "Booking", required: true },
    package: { type: Schema.Types.ObjectId, ref: "Package", required: true },
    customer: { type: Schema.Types.ObjectId, ref: "User", required: true },
    rating: { type: Number, required: true, min: 1, max: 5, validate: { validator: Number.isInteger, message: "{PATH} must be a whole number" } },
    comment: String,
  },
  { timestamps: true, versionKey: false },
);

// One review per booking. The database refuses a second one, even if two requests arrive together.
reviewSchema.index({ booking: 1 }, { unique: true });
reviewSchema.index({ package: 1, createdAt: -1 }); // a package's reviews, newest first

export const Review = model<ReviewFields>("Review", reviewSchema);
