/**
 * Format a date string or Date object for display.
 * All formatters return strings suitable for UI text.
 */

const fmt = (date, options) =>
  new Intl.DateTimeFormat("en-US", options).format(new Date(date));

/** "Jun 21, 2026" */
export const formatDate = (date) =>
  fmt(date, { month: "short", day: "numeric", year: "numeric" });

/** "June 21, 2026" */
export const formatDateLong = (date) =>
  fmt(date, { month: "long", day: "numeric", year: "numeric" });

/** "Jun 21" */
export const formatDateShort = (date) =>
  fmt(date, { month: "short", day: "numeric" });

/** "2 days ago" / "just now" / "3 months ago" */
export const timeAgo = (date) => {
  const seconds = Math.floor((Date.now() - new Date(date)) / 1000);
  const intervals = [
    { label: "year", secs: 31536000 },
    { label: "month", secs: 2592000 },
    { label: "week", secs: 604800 },
    { label: "day", secs: 86400 },
    { label: "hour", secs: 3600 },
    { label: "minute", secs: 60 },
  ];
  for (const { label, secs } of intervals) {
    const count = Math.floor(seconds / secs);
    if (count >= 1) return `${count} ${label}${count > 1 ? "s" : ""} ago`;
  }
  return "just now";
};
