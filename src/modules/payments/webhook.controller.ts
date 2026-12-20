import type { Request, Response } from "express";
import type Stripe from "stripe";
import { env } from "../../config/env.js";
import { getStripe } from "../../config/stripe.js";
import { AppError } from "../../utils/app-error.js";
import { failSession, settleSession } from "./settle.service.js";

// Stripe calls this by itself when a payment finishes. There is no login token here:
// the proof is the signature, which only someone with our webhook secret can make.
export const postWebhook = async (req: Request, res: Response) => {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    throw new AppError("Payments are not set up yet", 503);
  }
  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    // req.body is the raw text of the request (see app.ts). Any change to it breaks the signature.
    event = stripe.webhooks.constructEvent(req.body, req.header("stripe-signature") ?? "", env.STRIPE_WEBHOOK_SECRET);
  } catch {
    throw new AppError("Invalid signature", 400);
  }

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await settleSession(event.data.object);
      break;
    case "checkout.session.expired":
    case "checkout.session.async_payment_failed":
      await failSession(event.data.object.id);
      break;
  }

  // Any other event is fine too: answering 200 tells Stripe to stop sending it again
  res.json({ received: true });
};
