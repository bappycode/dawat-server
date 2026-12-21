import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";
import { errorHandler } from "./middlewares/error-handler.js";
import { notFound } from "./middlewares/not-found.js";
import { aiRoutes } from "./modules/ai/ai.routes.js";
import { analyticsRoutes } from "./modules/analytics/analytics.routes.js";
import { bookingsRoutes } from "./modules/bookings/bookings.routes.js";
import { categoriesRoutes } from "./modules/categories/categories.routes.js";
import { contactRoutes } from "./modules/contact/contact.routes.js";
import { healthRoutes } from "./modules/health/health.routes.js";
import { managerProfilesRoutes } from "./modules/manager-profiles/manager-profiles.routes.js";
import { notificationsRoutes } from "./modules/notifications/notifications.routes.js";
import { packagesRoutes } from "./modules/packages/packages.routes.js";
import { paymentsRoutes } from "./modules/payments/payments.routes.js";
import { postWebhook } from "./modules/payments/webhook.controller.js";
import { reviewsRoutes } from "./modules/reviews/reviews.routes.js";
import { usersRoutes } from "./modules/users/users.routes.js";

const app = express();

// Vercel sits in front of the app and passes on the visitor's address. This makes req.ip that address.
app.set("trust proxy", 1);

app.use(helmet());
app.use(
  cors({
    origin: env.CLIENT_URL,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
// Stripe's webhook needs the raw body to check its signature, so it must come BEFORE express.json()
app.post("/api/v1/payments/webhook", express.raw({ type: "application/json" }), postWebhook);
app.use(express.json());
if (env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// On Vercel, server.ts never runs, so nothing connects the database at startup.
// connectDB reuses the same connection, so only the first request pays for it.
// If the connection fails we only log it: routes that need the database will fail, /health stays honest.
app.use(async (_req, _res, next) => {
  try {
    await connectDB();
  } catch (error) {
    console.error("Database connection failed:", error);
  }
  next();
});

app.use("/api/v1/health", healthRoutes);
app.use("/api/v1/ai", aiRoutes);
app.use("/api/v1/contact", contactRoutes);
app.use("/api/v1/categories", categoriesRoutes);
app.use("/api/v1/packages", packagesRoutes);
app.use("/api/v1/notifications", notificationsRoutes);
app.use("/api/v1/bookings", bookingsRoutes);
app.use("/api/v1/analytics", analyticsRoutes);
app.use("/api/v1/payments", paymentsRoutes);
app.use("/api/v1/reviews", reviewsRoutes);
app.use("/api/v1/manager-profile", managerProfilesRoutes);
app.use("/api/v1", usersRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
