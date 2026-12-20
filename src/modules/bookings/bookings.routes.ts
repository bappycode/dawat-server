import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";
import { validate } from "../../middlewares/validate.js";
import { createBookingBodySchema, listBookingsQuerySchema } from "./booking.validation.js";
import { getBookingById, getBookings, postBooking } from "./bookings.controller.js";

export const bookingsRoutes = Router();

// Every booking route needs a signed-in user
bookingsRoutes.use(authenticate);

// Only customers book. Customers and managers read their own bookings (admins come in a later spec).
bookingsRoutes.post("/", authorize("customer"), validate("body", createBookingBodySchema), postBooking);
bookingsRoutes.get("/", authorize("customer", "manager"), validate("query", listBookingsQuerySchema), getBookings);
bookingsRoutes.get("/:id", authorize("customer", "manager"), getBookingById);
