import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";
import { validate } from "../../middlewares/validate.js";
import { postReview } from "./reviews.controller.js";
import { createReviewBodySchema } from "./reviews.validation.js";

export const reviewsRoutes = Router();

// Only a signed-in customer writes a review
reviewsRoutes.post("/", authenticate, authorize("customer"), validate("body", createReviewBodySchema), postReview);
