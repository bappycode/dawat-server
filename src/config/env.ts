import "dotenv/config";
import { z } from "zod";

// An empty value (like `STRIPE_SECRET_KEY=` copied from .env.example) counts as not set
const optional = <T extends z.ZodType>(schema: T) => z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    PORT: z.coerce.number().default(5000),
    MONGODB_URI: z.string().min(1),
    CLIENT_URL: z.url(),

    // Used to check login tokens made by the web app (Better Auth)
    AUTH_JWKS_URL: z.url(), // where the web app publishes its public keys
    AUTH_ISSUER: z.string().min(1), // who made the token (the web app address)
    AUTH_AUDIENCE: z.string().min(1), // who the token is for (the web app address)

    // Payments (Stripe, test mode only). Optional, so the API still starts without them;
    // the payment routes answer 503 "Payments are not set up yet" until the key is set.
    STRIPE_SECRET_KEY: optional(z.string().startsWith("sk_test_", "Use a Stripe TEST key (it starts with sk_test_)")),
    STRIPE_WEBHOOK_SECRET: optional(z.string().startsWith("whsec_", "The webhook signing secret starts with whsec_")),
    PAYMENT_CURRENCY: z.preprocess((value) => (value === "" ? undefined : value), z.enum(["bdt", "usd"]).default("bdt")), // what Stripe charges in (see Spec 05, D16)
    BDT_PER_USD: optional(z.coerce.number().positive()), // fixed rate, only used when PAYMENT_CURRENCY is usd
  })
  .refine((values) => values.PAYMENT_CURRENCY !== "usd" || values.BDT_PER_USD !== undefined, {
    path: ["BDT_PER_USD"],
    message: "Set BDT_PER_USD (for example 120) when PAYMENT_CURRENCY is usd",
  });

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("Invalid environment variables:");
  for (const issue of result.error.issues) {
    console.error(`  ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = result.data;
