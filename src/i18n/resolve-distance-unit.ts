import type { DistanceUnit, Locale } from "../types.js";
import { DEFAULT_LOCALE } from "./locale-converter.js";

/** Locales that read road distances in miles, lowercased for comparison. A region makes one of these on its own. */
const IMPERIAL_LOCALES = ["en-us", "en-lr", "my"];

/**
 * The unit a locale expects road distances in.
 *
 * Only the first entry of a fallback list is consulted, unlike `resolveLocale`, which takes the last: the first
 * is the locale the reader actually wants, while the last is the one translations are guaranteed for.
 */
export function resolveDistanceUnit(locale: Locale = DEFAULT_LOCALE): DistanceUnit {
  const preferred = (Array.isArray(locale) ? locale[0] : locale).trim().toLowerCase();

  return IMPERIAL_LOCALES.some((imperial) => preferred === imperial || preferred.startsWith(`${imperial}-`)) ? "mi" : "km";
}
