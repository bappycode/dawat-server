import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";
import { validate } from "../../middlewares/validate.js";
import { getLatestReviews, postReview } from "./reviews.controller.js";
import { createReviewBodySchema } from "./reviews.validation.js";

export const reviewsRoutes = Router();

// Public: the home page shows the newest reviews
reviewsRoutes.get("/latest", getLatestReviews);

// Only a signed-in customer writes a review
reviewsRoutes.post("/", authenticate, authorize("customer"), validate("body", createReviewBodySchema), postReview);
