/**
 * The language of every date shown. The rest of the interface is English only, so a date in the
 * reader's own language would sit among English words.
 */
const DATE_LOCALE = "en";

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * Never speaks of the future: a time ahead of the reader's clock is a server running fast, and
 * reads as just now.
 */
export function formatRelativeTime(dateString: string | Date): string {
  const date = typeof dateString === "string" ? new Date(dateString) : dateString;
  const now = new Date();
  const age = (now.getTime() - date.getTime()) / 1000; // in seconds

  // An unreadable date has no parts to format.
  if (Number.isNaN(age)) return String(dateString);
  if (Math.abs(age) >= DAY) return shortDate(date, now);
  if (age < MINUTE) return "a moment ago";
  if (age < HOUR) return ago(Math.floor(age / MINUTE), "minute");

  return ago(Math.floor(age / HOUR), "hour");
}

export function formatFullTime(dateString: string | Date): string {
  const date = new Date(dateString);
  return Number.isNaN(date.getTime()) ? String(dateString) : date.toLocaleString(DATE_LOCALE);
}

/** The form a `time` element's `datetime` takes, or nothing for an unreadable date. */
export function machineTime(dateString: string): string | undefined {
  const date = new Date(dateString);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

/** Without a year and with one. */
const shortDateFormats = new Map<boolean, Intl.DateTimeFormat>();

// Making a formatter costs far more than using one, and each older comment needs a date on every
// render.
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
