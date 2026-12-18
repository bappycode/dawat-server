import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(5000),
  MONGODB_URI: z.string().min(1),
  CLIENT_URL: z.url(),

  // Used to check login tokens made by the web app (Better Auth)
  AUTH_JWKS_URL: z.url(), // where the web app publishes its public keys
  AUTH_ISSUER: z.string().min(1), // who made the token (the web app address)
  AUTH_AUDIENCE: z.string().min(1), // who the token is for (the web app address)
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
