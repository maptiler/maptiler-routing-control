import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime, formatDistance, formatDuration, formatTime } from "../src/format";
import type { DistanceUnit } from "../src/types";

describe("formatDuration", () => {
  it.each([
    [0, /^0s$/],
    [1, /^1s$/],
    [45, /^45s$/],
    [59, /^59s$/],
    [60, /^1m$/],
    [90, /^1m\s30s$/],
    [600, /^10m$/],
    [3540, /^59m$/],
    [3600, /^1h$/],
    [5400, /^1h\s30m$/],
    [7200, /^2h$/],
    [45296, /^12h\s35m$/],
    [86340, /^23h\s59m$/],
    [86400, /^1d$/],
    [90000, /^1d 1h$/],
    [180000, /^2d\s2h$/],
  ])("reads %i seconds as %s", (duration, expected) => {
    expect(formatDuration(duration, "en")).toMatch(expected);
  });

  it.each([
    [59.4, /^59s$/],
    [59.6, /^1m$/],
    [899.4, /^14m\s59s$/],
    [899.6, /^15m$/],
    [3599, /^59m\s59s$/],
    [3599.7, /^1h$/],
    [86399.7, /^1d$/],
  ])("carries %f seconds into %s", (duration, expected) => {
    expect(formatDuration(duration, "en")).toMatch(expected);
  });

  it("never shows a part that has come to a whole unit", () => {
    for (let duration = 0; duration < 7200; duration += 0.3) {
      expect(formatDuration(duration, "en")).not.toMatch(/\b60[sm]\b/);
    }
  });
});

describe("formatDistance", () => {
  it.each([
    [0, /^0\sm$/],
    [0.0004, /^0\sm$/],
    [0.25, /^250\sm$/],
    [0.5, /^500\sm$/],
    [0.999, /^999\sm$/],
    [1, /^1\skm$/],
    [1.25, /^1.3\skm$/],
    [12.345, /^12.3\skm$/],
    [1234.5, /^1,234.5\skm$/],
  ])("reads %f km as %s", (length, expected) => {
    expect(formatDistance(length, "km", "en")).toMatch(expected);
  });

  it.each([
    [0, /^0\sft$/],
    [0.25, /^1,320\sft$/],
    [0.5, /^2,640\sft$/],
    [0.9999, /^5,279\sft$/],
    [1, /^1\smi$/],
    [2.345, /^2.3\smi$/],
    [120.5, /^120.5\smi$/],
  ])("reads %f mi as %s", (length, expected) => {
    expect(formatDistance(length, "mi", "en")).toMatch(expected);
  });

  it.each([
    [0.99999, "km", /^1\skm$/],
    [0.99999, "mi", /^1\smi$/],
  ])("reads %f %s as %s once rounded", (length, distanceUnit, expected) => {
    expect(formatDistance(length, distanceUnit as DistanceUnit, "en")).toMatch(expected);
  });
});

describe("formatTime, formatDate and formatDateTime", () => {
  const afternoon = new Date(2024, 0, 31, 14, 5);
  const justAfterMidnight = new Date(2024, 0, 31, 0, 5);

  it.each([
    ["en", "2:05 PM", "1/31", "1/31, 2:05 PM"],
    ["en-GB", "14:05", "31/01", "31/01, 14:05"],
    ["cs", "14:05", "31. 1.", "31. 1. 14:05"],
  ])("writes %s as %s, %s and %s", (locale, time, date, dateTime) => {
    expect(formatTime(afternoon, locale as "en")).toBe(time);
    expect(formatDate(afternoon, locale as "en")).toBe(date);
    expect(formatDateTime(afternoon, locale as "en")).toBe(dateTime);
  });

  it("writes the hour after midnight the way the locale counts hours", () => {
    expect(formatTime(justAfterMidnight, "en")).toBe("12:05 AM");
    expect(formatTime(justAfterMidnight, "en-GB")).toBe("00:05");
  });
});
