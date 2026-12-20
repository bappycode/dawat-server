import { env } from "../../config/env.js";

export type Charge = {
  currency: "bdt" | "usd"; // what Stripe charges in
  amount: number; // in Stripe's smallest unit (paisa or cents), always a whole number
};

// Turns a booking total (whole BDT) into what Stripe is asked to charge.
//  - bdt: BDT has two decimals, so 25,000 BDT is 2,500,000 paisa.
//  - usd: the fallback when Stripe refuses BDT. A fixed rate from the env, rounded to whole cents.
// Pure on purpose (rate passed in), so the rule is easy to read and to test.
export const toCharge = (
  totalBdt: number,
  currency: Charge["currency"] = env.PAYMENT_CURRENCY,
  bdtPerUsd: number | undefined = env.BDT_PER_USD,
): Charge => {
  if (currency === "usd") {
    if (!bdtPerUsd) {
      throw new Error("BDT_PER_USD is needed to charge in usd");
    }
    return { currency, amount: Math.round((totalBdt * 100) / bdtPerUsd) };
  }
  return { currency, amount: totalBdt * 100 };
};
