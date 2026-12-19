// A real MongoDB id is exactly 24 hex characters.
// (Mongoose's own isValid also accepts any 12-character text, which we do not want.)
const objectIdPattern = /^[0-9a-f]{24}$/i;

export const isObjectId = (value: string) => objectIdPattern.test(value);
