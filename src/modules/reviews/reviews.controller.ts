import type { Request, Response } from "express";
import { getAuthUser } from "../../middlewares/authenticate.js";
import { sendResponse } from "../../utils/send-response.js";
import { createReview, listLatestReviews, listPackageReviews } from "./reviews.service.js";
import type { CreateReviewBody, ListReviewsQuery } from "./reviews.validation.js";

export const postReview = async (req: Request, res: Response) => {
  const { id } = getAuthUser(req);
  const body: CreateReviewBody = res.locals.body; // already checked and cleaned by validate()

  sendResponse(res, { statusCode: 201, message: "Thank you for your review", data: await createReview(id, body) });
};

export const getLatestReviews = async (_req: Request, res: Response) => {
  sendResponse(res, { message: "Latest reviews", data: await listLatestReviews() });
};

export const getPackageReviews = async (req: Request, res: Response) => {
  const query: ListReviewsQuery = res.locals.query;
  const { items, meta } = await listPackageReviews(String(req.params.id), query);

  sendResponse(res, { message: "Reviews", data: items, meta });
};
