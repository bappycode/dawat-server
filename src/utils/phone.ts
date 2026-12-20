import { z } from "zod";
import { emptyToUndefined } from "./empty-to-undefined.js";

// One phone rule for the whole API: 7 to 20 characters of digits, spaces, "+" or "-"
const phonePattern = /^\+?[\d\s-]{7,20}$/;
const phoneMessage = "Phone must be 7 to 20 characters: digits, spaces, + or -";

// A phone number that must be given
export const requiredPhoneSchema = z
  .string({ error: "Phone is required" })
  .trim()
  .regex(phonePattern, phoneMessage);

// A phone number that may be left empty
export const optionalPhoneSchema = z.preprocess(emptyToUndefined, z.string().trim().regex(phonePattern, phoneMessage).optional());
