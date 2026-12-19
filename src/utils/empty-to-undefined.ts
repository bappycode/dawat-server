// A form sends "" for a box the user left empty. For zod's `preprocess`, this turns "" into
// `undefined`, so an empty optional box means "not given" instead of "an empty text".
export const emptyToUndefined = (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value);
