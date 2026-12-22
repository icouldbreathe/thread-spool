import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatFullTime, formatRelativeTime, machineTime } from "@/core/utils/time";

const now = new Date("2026-01-10T12:00:00.000Z");
const secondsAgo = (seconds: number) => new Date(now.getTime() - seconds * 1000);

const minute = 60;
const hour = 60 * minute;
const day = 24 * hour;

describe("relative comment time", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
  });

  afterEach(() => vi.useRealTimers());

  // A negative age is a server clock running ahead of the reader's.
  it.each([0, 1, 30, 59.9, -1, -5 * minute, -3 * hour])(
    "calls an age of %s seconds a moment ago",
    (age) => {
      expect(formatRelativeTime(secondsAgo(age))).toBe("a moment ago");
    },
  );

  // Whole units only: nothing is rounded up into the next one.
  it.each([
    [minute, "1 minute ago"],
    [2 * minute - 1, "1 minute ago"],
    [2 * minute, "2 minutes ago"],
    [hour - 1, "59 minutes ago"],
    [hour, "1 hour ago"],
    [2 * hour, "2 hours ago"],
    [day - 1, "23 hours ago"],
  ])("counts an age of %s seconds", (age, text) => {
    expect(formatRelativeTime(secondsAgo(age))).toBe(text);
  });

  const shortDate = (date: Date, options: Intl.DateTimeFormatOptions = {}) =>
    new Intl.DateTimeFormat("en", { month: "short", day: "numeric", ...options }).format(date);

  // From a day on, either side of the reader's clock.
  it.each([day, 8 * day, -2 * day])("writes a short date at %s seconds", (age) => {
    const date = secondsAgo(age);
    expect(formatRelativeTime(date)).toBe(shortDate(date));
    expect(formatRelativeTime(date)).not.toContain("2026");
  });

  it.each([
    [40 * day, "2025"],
    [400 * day, "2024"],
  ])("names another year at %s seconds", (age, year) => {
    const date = secondsAgo(age);
    expect(formatRelativeTime(date)).toBe(shortDate(date, { year: "numeric" }));
    expect(formatRelativeTime(date)).toContain(year);
  });

  it("writes dates in English whatever the reader's language", () => {
    const date = new Date(2020, 0, 15, 12);
    expect(formatRelativeTime(date)).toBe("Jan 15, 2020");
  });

  it("makes each date formatter once", () => {
    const dates = [secondsAgo(8 * day), secondsAgo(400 * day)];
    const first = dates.map((date) => formatRelativeTime(date));
    const create = vi.spyOn(Intl, "DateTimeFormat");

    expect(dates.map((date) => formatRelativeTime(date))).toEqual(first);
    expect(create).not.toHaveBeenCalled();

    create.mockRestore();
  });

  it("reads an ISO string", () => {
    expect(formatRelativeTime(secondsAgo(minute).toISOString())).toBe("1 minute ago");
  });

  it("gives an unreadable date as sent, and no machine-readable form", () => {
    expect(formatRelativeTime("not a date")).toBe("not a date");
    expect(formatFullTime("not a date")).toBe("not a date");
    expect(machineTime("not a date")).toBeUndefined();
  });

  it("gives a machine-readable time whatever form the date was sent in", () => {
    expect(machineTime("July 4, 2026 10:30 UTC")).toBe("2026-07-04T10:30:00.000Z");
  });
});
