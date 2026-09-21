import type { Locale, SimpleLocale } from "../types.ts";
import { resolveLocale } from "./resolve-locale.ts";
import { defaultTranslations, type Translations } from "./translations.ts";

export type TranslationOverrides = Partial<Record<SimpleLocale, Partial<Translations>>>;

class TranslationsConfig {
  #overrides: TranslationOverrides = {};

  /**
   * Merge custom translation strings on top of the built-in dictionary, e.g. to fix a wording
   * or to support a locale variant not covered by `SimpleLocale`'s base language codes.
   * Can be called multiple times; later calls merge over earlier ones.
   */
  setOverrides(overrides: TranslationOverrides): void {
    for (const locale of Object.keys(overrides) as SimpleLocale[]) {
      this.#overrides[locale] = { ...this.#overrides[locale], ...overrides[locale] };
    }
  }

  get(locale: SimpleLocale): Translations {
    return { ...defaultTranslations.en, ...defaultTranslations[locale], ...this.#overrides[locale] };
  }
}

/** Global, singleton translations config — set overrides once before rendering, similar to `@maptiler/client`'s `config`. */
export const translationsConfig = new TranslationsConfig();

export function t(key: keyof Translations, locale?: Locale): string {
  return translationsConfig.get(resolveLocale(locale))[key];
}
