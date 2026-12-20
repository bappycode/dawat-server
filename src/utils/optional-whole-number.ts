import { z } from "zod";

// A whole number from the URL (it arrives as text). An empty value counts as "not given".
// Used for page, limit and price filters on every list endpoint.
export const optionalWholeNumber = (label: string, min: number, max?: number) => {
  const number = z.coerce
    .number({ error: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(min, `${label} must be ${min} or more`);
  const limited = max === undefined ? number : number.max(max, `${label} must be ${max} or less`);

  return z.preprocess((value) => (value === "" ? undefined : value), limited.optional());
};
