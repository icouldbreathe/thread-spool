/**
 * The language of every date shown. The rest of the interface is English only, so a
 * date in the reader's own language would sit among English words. Time zone and
 * calendar still follow the reader's device.
 */
const DATE_LOCALE = "en";

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * "a moment ago", whole minutes, whole hours, then a short date from a day on,
 * with its year when that is not the current one. It never speaks of the future:
 * a time ahead of the reader's clock is a server running fast, and reads as just
 * now.
 */
export function formatRelativeTime(dateString: string | Date): string {
  const date = typeof dateString === "string" ? new Date(dateString) : dateString;
  const now = new Date();
  const age = (now.getTime() - date.getTime()) / 1000; // in seconds

  // An unreadable date has no parts to format.
  if (Number.isNaN(age)) return String(date);
  if (Math.abs(age) >= DAY) return shortDate(date, now);
  if (age < MINUTE) return "a moment ago";
  if (age < HOUR) return ago(Math.floor(age / MINUTE), "minute");
  return ago(Math.floor(age / HOUR), "hour");
}

/** The full date and time, for a tooltip. */
export function formatFullTime(dateString: string | Date): string {
  return new Date(dateString).toLocaleString(DATE_LOCALE);
}

/** Without a year and with one. */
const shortDateFormats = new Map<boolean, Intl.DateTimeFormat>();

// Making a formatter costs far more than using one, and each older comment needs
// a date on every render, so each is made once and kept.
function shortDate(date: Date, now: Date): string {
  const withYear = date.getFullYear() !== now.getFullYear();
  let format = shortDateFormats.get(withYear);
  if (!format) {
    format = new Intl.DateTimeFormat(DATE_LOCALE, {
      month: "short",
      day: "numeric",
      year: withYear ? "numeric" : undefined,
    });
    shortDateFormats.set(withYear, format);
  }
  return format.format(date);
}

function ago(count: number, unit: "minute" | "hour"): string {
  return `${count} ${unit}${count === 1 ? "" : "s"} ago`;
}
