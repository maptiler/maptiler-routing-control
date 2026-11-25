import type { Locale } from "../types.js";

export const DEFAULT_LOCALE: Locale = ["en-150", "en-DE", "en-GB", "en"];

/** Parses a comma-separated locales or JSON of locales */
export const localeConverter = {
  fromAttribute: (value: string | null): Locale => {
    if (!value) return DEFAULT_LOCALE;
    try {
      // JSON.parse yields null for the literal string "null"
      return (JSON.parse(value) as Locale | null) ?? DEFAULT_LOCALE;
    } catch {
      return value.split(",").map((locale) => locale.trim()) as Locale;
    }
  },
  toAttribute: (value: Locale): string => [value].flat().join(","),
};
