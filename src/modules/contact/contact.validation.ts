import { z } from "zod";

const text = (label: string, min: number, max: number) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be ${max} characters or less`);

export const contactBodySchema = z.object({
  name: text("Name", 2, 60),
  email: z.string({ error: "Email is required" }).trim().toLowerCase().pipe(z.email("Enter a valid email")),
  message: text("Message", 10, 1000),
});

export type ContactBody = z.infer<typeof contactBodySchema>;
