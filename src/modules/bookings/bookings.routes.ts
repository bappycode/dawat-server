import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";
import { validate } from "../../middlewares/validate.js";
import {
  adminCancelBodySchema,
  createBookingBodySchema,
  decisionBodySchema,
  listBookingsQuerySchema,
  progressBodySchema,
  reportIssueBodySchema,
  resolveIssueBodySchema,
} from "./booking.validation.js";
import {
  getBookingById,
  getBookings,
  patchAdminCancel,
  patchCancel,
  patchDecision,
  patchProgress,
  patchResolveIssue,
  postBooking,
  postIssue,
} from "./bookings.controller.js";

export const bookingsRoutes = Router();

// Every booking route needs a signed-in user
bookingsRoutes.use(authenticate);

// Only customers book. Customers and managers read their own bookings, the admin reads the whole list.
bookingsRoutes.post("/", authorize("customer"), validate("body", createBookingBodySchema), postBooking);
bookingsRoutes.get("/", authorize("customer", "manager", "admin"), validate("query", listBookingsQuerySchema), getBookings);
bookingsRoutes.get("/:id", authorize("customer", "manager", "admin"), getBookingById);

// The customer can cancel while the booking is pending. The manager answers it and then moves it forward.
bookingsRoutes.patch("/:id/cancel", authorize("customer"), patchCancel);
// The admin can stop an inappropriate or fraudulent booking
bookingsRoutes.patch("/:id/admin-cancel", authorize("admin"), validate("body", adminCancelBodySchema), patchAdminCancel);
// A customer reports a problem with a booking, the admin answers it
bookingsRoutes.post("/:id/issue", authorize("customer"), validate("body", reportIssueBodySchema), postIssue);
bookingsRoutes.patch("/:id/issue/resolve", authorize("admin"), validate("body", resolveIssueBodySchema), patchResolveIssue);
bookingsRoutes.patch("/:id/decision", authorize("manager"), validate("body", decisionBodySchema), patchDecision);
bookingsRoutes.patch("/:id/progress", authorize("manager"), validate("body", progressBodySchema), patchProgress);
