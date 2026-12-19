// Makes text safe to put inside a regular expression: every special character
// (. * + ? ( ) [ ] and so on) is turned into a plain one. So a search for "(" or ".*"
// looks for those exact letters, instead of breaking the query or matching everything.
export const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
