import { randomInt } from "node:crypto";

// No 0, O, 1, I or L, so an id read aloud or from a screenshot is never mistaken
const letters = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

// A readable, hard-to-guess id for a payment, like TXN-20261220-7H3KQ9ZD.
// Uniqueness is guaranteed by the database index, not by luck: a clash would be refused and retried.
export const newTransactionId = (now = new Date()) => {
  const day = now.toISOString().slice(0, 10).replaceAll("-", "");
  const random = Array.from({ length: 8 }, () => letters[randomInt(letters.length)]).join("");
  return `TXN-${day}-${random}`;
};
