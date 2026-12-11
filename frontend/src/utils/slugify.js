/**
 * Convert a string to a URL-safe slug.
 * Mirrors the backend slugify utility for consistency.
 * @param {string} str
 * @returns {string}
 */
export const slugify = (str) =>
  str
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/[^\w-]+/g, "")
    .replace(/--+/g, "-")
    .replace(/^-+|-+$/g, "");
