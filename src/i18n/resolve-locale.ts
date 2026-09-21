import type { Locale, SimpleLocale } from "../types.ts";
import { DEFAULT_LOCALE } from "./locale-converter.ts";

/** Reduces a `Locale` (which may be region-tagged and/or a fallback list) down to the base language code used to key translations. */
export function resolveLocale(locale: Locale = DEFAULT_LOCALE): SimpleLocale {
  let value: string | string[] = locale;
  if (Array.isArray(value)) {
    value = value[value.length - 1];
  }
  return value.split(/\W/)[0] as SimpleLocale;
}
