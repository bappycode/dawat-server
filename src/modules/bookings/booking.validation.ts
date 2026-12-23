import { z } from "zod";
import { emptyToUndefined } from "../../utils/empty-to-undefined.js";
import { optionalWholeNumber } from "../../utils/optional-whole-number.js";
import { requiredPhoneSchema } from "../../utils/phone.js";
import { isObjectId } from "../../utils/object-id.js";
import { bookingStatuses, eventTypes, paymentStatuses, issueStatuses } from "./booking.model.js";

const DAY = 24 * 60 * 60 * 1000;
const BANGLADESH_OFFSET = 6 * 60 * 60 * 1000; // Bangladesh time is UTC+6

// Tomorrow's date in Bangladesh, as "YYYY-MM-DD". The earliest day an event can be booked for.
// "YYYY-MM-DD" strings compare correctly with < and >, so no date maths is needed afterwards.
export const tomorrowInBangladesh = () => new Date(Date.now() + BANGLADESH_OFFSET + DAY).toISOString().slice(0, 10);

// Why a date text is not acceptable, or null when it is fine. It never throws, whatever the text is.
const eventDateProblem = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return "Choose the event date";

  const date = new Date(`${value}T00:00:00Z`);
  // 2026-02-31 becomes 2026-03-03 in JavaScript, so a real day must read back the same
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return "Choose a real date";

  return value >= tomorrowInBangladesh() ? null : "The event must be tomorrow or later";
};

// A real calendar day that is tomorrow or later. The result is that day at 00:00 UTC.
const eventDateSchema = z
  .string({ error: "Event date is required" })
  .trim()
  .superRefine((value, context) => {
    const problem = eventDateProblem(value);
    if (problem) context.addIssue({ code: "custom", message: problem });
  })
  .transform((value) => new Date(`${value}T00:00:00Z`));

const requiredText = (label: string, min: number, max: number) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be ${max} characters or less`);

// POST /bookings. Notice what is NOT here: price, total, manager, status.
// The server takes those from the database. Anything extra in the body is dropped by zod.
export const createBookingBodySchema = z.object({
  packageId: z
    .string({ error: "Package is required" })
    .trim()
    .regex(/^[0-9a-f]{24}$/i, "Choose a package"),
  eventType: z.enum(eventTypes, { error: `Event type must be one of: ${eventTypes.join(", ")}` }),
  eventDate: eventDateSchema,
  location: z.object(
    {
      address: requiredText("Address", 5, 200),
      city: requiredText("City", 2, 60),
    },
    { error: "Location is required" },
  ),
  // The package's own minimum is checked in the service (it needs the database)
  guestCount: z
    .number({ error: "Guest count must be a number" })
    .int("Guest count must be a whole number")
    .min(1, "Guest count must be 1 or more")
    .max(10_000, "Guest count must be 10,000 or less"),
  contactPhone: requiredPhoneSchema,
  specialRequirements: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(1000, "Special requirements must be 1000 characters or less").optional(),
  ),
});

// A day typed as "2026-12-25", turned into the date the database stores for event days (00:00 UTC)
const dayFilter = (name: string) =>
  z.preprocess(
    emptyToUndefined,
    z.iso
      .date({ error: `${name} must be a date like 2026-12-25` })
      .transform((day) => new Date(`${day}T00:00:00.000Z`))
      .optional(),
  );

// GET /bookings?status=pending&page=2
// search, manager, customer, issue, paymentStatus, eventFrom and eventTo are only used for an admin (see listBookings)
export const listBookingsQuerySchema = z.object({
  status: z
    .enum(["all", "upcoming", ...bookingStatuses], { error: `status must be all, upcoming or one of: ${bookingStatuses.join(", ")}` })
    .default("all"),
  search: z.preprocess(emptyToUndefined, z.string().trim().max(100, "search must be 100 characters or less").optional()),
  manager: z.preprocess(emptyToUndefined, z.string().refine(isObjectId, "manager must be a valid id").optional()),
  paymentStatus: z
    .enum(["all", ...paymentStatuses], { error: `paymentStatus must be all or one of: ${paymentStatuses.join(", ")}` })
    .default("all"),
  customer: z.preprocess(emptyToUndefined, z.string().refine(isObjectId, "customer must be a valid id").optional()),
  issue: z.enum(["all", ...issueStatuses], { error: "issue must be all, open or resolved" }).default("all"),
  eventFrom: dayFilter("eventFrom"),
  eventTo: dayFilter("eventTo"),
  page: optionalWholeNumber("page", 1).transform((page) => page ?? 1),
  limit: optionalWholeNumber("limit", 1, 50).transform((limit) => limit ?? 10),
});

export type CreateBookingBody = z.infer<typeof createBookingBodySchema>;
export type ListBookingsQuery = z.infer<typeof listBookingsQuerySchema>;

// PATCH /bookings/:id/decision. Rejecting needs a reason, which the customer will read.
export const decisionBodySchema = z
  .object({
    action: z.enum(["accept", "reject"], { error: "action must be accept or reject" }),
    reason: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .trim()
        .min(3, "Reason must be at least 3 characters")
        .max(500, "Reason must be 500 characters or less")
        .optional(),
    ),
  })
  .superRefine((body, context) => {
    if (body.action === "reject" && !body.reason) {
      context.addIssue({ code: "custom", path: ["reason"], message: "Give a reason for rejecting" });
    }
  });

// PATCH /bookings/:id/progress. Only the three steps after "confirmed". The order is checked in the service.
export const progressBodySchema = z.object({
  status: z.enum(["preparation", "in_progress", "completed"], {
    error: "status must be preparation, in_progress or completed",
  }),
});

// PATCH /bookings/:id/admin-cancel. The admin cancels an inappropriate or fraudulent booking and says why.
export const adminCancelBodySchema = z.object({
  reason: z
    .string({ error: "Give a reason for cancelling" })
    .trim()
    .min(3, "Reason must be at least 3 characters")
    .max(500, "Reason must be 500 characters or less"),
});

export type DecisionBody = z.infer<typeof decisionBodySchema>;
export type AdminCancelBody = z.infer<typeof adminCancelBodySchema>;
export type ProgressBody = z.infer<typeof progressBodySchema>;

// POST /bookings/:id/issue (the customer) and PATCH /bookings/:id/issue/resolve (the admin)
export const reportIssueBodySchema = z.object({ message: requiredText("Message", 3, 500) });
export const resolveIssueBodySchema = z.object({ reply: requiredText("Reply", 3, 500) });

export type ReportIssueBody = z.infer<typeof reportIssueBodySchema>;
export type ResolveIssueBody = z.infer<typeof resolveIssueBodySchema>;
