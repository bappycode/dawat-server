import Stripe from "stripe";
import { AppError } from "../utils/app-error.js";
import { env } from "./env.js";

// The one Stripe client for the whole API. It only exists on the server: the web app never sees the key.
// With no key set it is null, and getStripe() answers 503, so the rest of the API keeps working.
const client = env.STRIPE_SECRET_KEY ? new Stripe(env.STRIPE_SECRET_KEY) : null;

export const getStripe = () => {
  if (!client) {
    throw new AppError("Payments are not set up yet", 503);
  }
  return client;
};
