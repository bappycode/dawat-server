import "dotenv/config";
import { z } from "zod";

// An empty value (like `STRIPE_SECRET_KEY=` copied from .env.example) counts as not set
const optional = <T extends z.ZodType>(schema: T) => z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(5000),
  MONGODB_URI: z.string().min(1),
  CLIENT_URL: z.url(),

  // Used to check login tokens made by the web app (Better Auth)
  AUTH_JWKS_URL: z.url(), // where the web app publishes its public keys
  AUTH_ISSUER: z.string().min(1), // who made the token (the web app address)
  AUTH_AUDIENCE: z.string().min(1), // who the token is for (the web app address)

  // Payments (Stripe, test mode only). Optional, so the API still starts without them;
  // the payment routes answer 503 until they are set.
  STRIPE_SECRET_KEY: optional(z.string().startsWith("sk_test_", "Use a Stripe TEST key (it starts with sk_test_)")),
  STRIPE_WEBHOOK_SECRET: optional(z.string().startsWith("whsec_", "The webhook signing secret starts with whsec_")),

  // The assistant (Google Gemini). Optional: without it, the chat answers 503.
  GEMINI_API_KEY: optional(z.string()),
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
