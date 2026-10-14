import type { DistanceUnit, Locale } from "./types.ts";

const FEET_PER_MILE = 5280;
const METERS_PER_KILOMETER = 1000;

/**
 * Formats a distance that is already expressed in `distanceUnit`, scaling down to metres or feet below one
 * unit so short values don't read as "0.5 km". `Intl` localizes the unit itself.
 */
export function formatDistance(length: number, distanceUnit: DistanceUnit, locale?: Locale): string {
  const metric = distanceUnit !== "mi";
  const subUnitsPerUnit = metric ? METERS_PER_KILOMETER : FEET_PER_MILE;
  const subUnits = Math.round(length * subUnitsPerUnit);

  if (subUnits < subUnitsPerUnit) {
    return subUnits.toLocaleString(locale, {
      style: "unit",
      unit: metric ? "meter" : "foot",
      maximumFractionDigits: 0,
    });
  }

  return length.toLocaleString(locale, {
    style: "unit",
    unit: metric ? "kilometer" : "mile",
    maximumFractionDigits: 1,
  });
}

/** Shared by the duration parts below - "narrow" is what keeps English at "1h 30m" rather than "1 hr, 30 min". */
function formatUnit(value: number, unit: "second" | "minute" | "hour" | "day", locale?: Locale): string {
  return value.toLocaleString(locale, { style: "unit", unit, unitDisplay: "narrow" });
}

/**
 * Seconds into a compact duration like "1h 30m", dropping to the two largest meaningful units.
 *
 * @TODO use Intl.DurationFormat instead if we switch to TypeScript >=6.0.0 before release
 */
export function formatDuration(duration: number, locale?: Locale): string {
  const totalSeconds = Math.round(duration);
  if (totalSeconds < 60) {
    return formatUnit(totalSeconds, "second", locale);
  }

  if (totalSeconds < 60 * 60) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    if (seconds === 0) return formatUnit(minutes, "minute", locale);
    return `${formatUnit(minutes, "minute", locale)} ${formatUnit(seconds, "second", locale)}`;
  }

  const totalMinutes = Math.round(totalSeconds / 60);
  if (totalMinutes < 24 * 60) {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (minutes === 0) return formatUnit(hours, "hour", locale);
    return `${formatUnit(hours, "hour", locale)} ${formatUnit(minutes, "minute", locale)}`;
  }

  const totalHours = Math.round(totalMinutes / 60);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (hours === 0) return formatUnit(days, "day", locale);
  return `${formatUnit(days, "day", locale)} ${formatUnit(hours, "hour", locale)}`;
}

/** Time of day, e.g. "14:30" or "2:30 PM". */
export function formatTime(date: Date, locale?: Locale): string {
  return date.toLocaleTimeString(locale, { hour: "numeric", minute: "numeric" });
}

/** Day and month only, e.g. "31. 12." or "12/31". */
export function formatDate(date: Date, locale?: Locale): string {
  return date.toLocaleDateString(locale, { day: "numeric", month: "numeric" });
}

/** Day, month and time of day, e.g. "31/12, 9:05 PM". */
export function formatDateTime(date: Date, locale?: Locale): string {
  return date.toLocaleString(locale, { day: "numeric", month: "numeric", hour: "numeric", minute: "numeric" });
}
