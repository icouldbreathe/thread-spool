export function formatRelativeTime(dateString: string | Date): string {
  const date =
    typeof dateString === "string" ? new Date(dateString) : dateString;
  const now = new Date();
  const diff = (date.getTime() - now.getTime()) / 1000; // in seconds
  const absDiff = Math.abs(diff);

  if (absDiff > 60 * 60 * 24) {
    return date.toLocaleString();
  }

  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 60 * 60 * 24 * 365],
    ["month", 60 * 60 * 24 * 30],
    ["week", 60 * 60 * 24 * 7],
    ["day", 60 * 60 * 24],
    ["hour", 60 * 60],
    ["minute", 60],
    ["second", 1],
  ];

  for (const [unit, seconds] of units) {
    if (absDiff >= seconds || unit === "second") {
      const value = Math.round(diff / seconds);
      return rtf.format(value, unit);
    }
  }

  return "just now";
}
