import { Types } from "mongoose";
import { AppError } from "../../utils/app-error.js";
import { isObjectId } from "../../utils/object-id.js";
import { Booking } from "../bookings/booking.model.js";
import { Package } from "../packages/package.model.js";
import { publicPackageFilter } from "../packages/package-visibility.js";
import { User } from "../users/user.model.js";
import { Review } from "./review.model.js";
import type { CreateReviewBody, ListReviewsQuery } from "./reviews.validation.js";

// A customer reviews a booking once, after the event is completed and paid
export const createReview = async (customerId: string, body: CreateReviewBody) => {
  // Someone else's booking and a made-up id give the same 404
  const booking = isObjectId(body.bookingId)
    ? await Booking.findOne({ _id: body.bookingId, customer: customerId }).select("package status paymentStatus").lean()
    : null;

  if (!booking) {
    throw new AppError("Booking not found", 404);
  }
  if (booking.status !== "completed" || booking.paymentStatus !== "paid") {
    throw new AppError("You can review a booking after the event is completed and paid", 409);
  }
  if (await Review.exists({ booking: booking._id })) {
    throw new AppError("You have already reviewed this booking", 409);
  }

  const review = await Review.create({
    booking: booking._id,
    package: booking.package,
    customer: customerId,
    rating: body.rating,
    comment: body.comment,
  });

  return { id: String(review._id), rating: review.rating, comment: review.comment, createdAt: review.createdAt };
};

// "Rahim Uddin" becomes "Rahim": reviews are public, so only the first name is shown
const firstName = (name: string) => name.split(" ")[0];

// The newest written reviews of public packages, for the home page
export const listLatestReviews = async () => {
  const packages = await Package.find(publicPackageFilter).select("name").lean();
  const packageNames = new Map(packages.map((item) => [String(item._id), item.name]));

  const reviews = await Review.find({ package: { $in: packages.map((item) => item._id) }, comment: { $gt: "" } })
    .sort({ createdAt: -1, _id: -1 })
    .limit(3)
    .select("package customer rating comment createdAt")
    .lean();
  const people = await User.find({ _id: { $in: reviews.map((review) => review.customer) } }).select("name").lean();
  const names = new Map(people.map((person) => [String(person._id), person.name]));

  return reviews.map((review) => ({
    id: String(review._id),
    reviewer: firstName(names.get(String(review.customer)) ?? "Customer"),
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt,
    packageName: packageNames.get(String(review.package)),
  }));
};

// A public package's reviews, newest first, with the average rating of all of them
export const listPackageReviews = async (packageId: string, query: ListReviewsQuery) => {
  // A hidden, deleted or made-up package gives the same 404 as the package page
  if (!isObjectId(packageId) || !(await Package.exists({ _id: packageId, ...publicPackageFilter }))) {
    throw new AppError("Package not found", 404);
  }
  const filter = { package: new Types.ObjectId(packageId) };

  const [reviews, [totals]] = await Promise.all([
    Review.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .select("customer rating comment createdAt")
      .lean(),
    Review.aggregate<{ count: number; average: number }>([
      { $match: filter },
      { $group: { _id: null, count: { $sum: 1 }, average: { $avg: "$rating" } } },
    ]),
  ]);

  const total = totals?.count ?? 0;
  const people = await User.find({ _id: { $in: reviews.map((review) => review.customer) } }).select("name").lean();
  const names = new Map(people.map((person) => [String(person._id), person.name]));

  return {
    items: reviews.map((review) => ({
      id: String(review._id),
      reviewer: firstName(names.get(String(review.customer)) ?? "Customer"),
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt,
    })),
    meta: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
      average: totals ? Math.round(totals.average * 10) / 10 : null, // for example 4.6, or null with no reviews yet
    },
  };
};
