import { describe, expect, it } from "vitest";
import { defaultTranslations, resolveDistanceUnit, resolveLocale, t, translationsConfig } from "../src/i18n";
import type { Locale, SimpleLocale } from "../src/types";

describe("resolveLocale", () => {
  it.each([
    [undefined, "en"],
    ["cs", "cs"],
    ["cs-CZ", "cs"],
    [["de", "cs"], "cs"],
  ] as const)("takes %s down to the language %s translations are kept under", (locale, expected) => {
    expect(resolveLocale(locale as Locale)).toBe(expected);
  });
});

describe("resolveDistanceUnit", () => {
  it.each([
    [undefined, "km"],
    ["en", "km"],
    ["en-GB", "km"],
    ["en-US", "mi"],
    ["en-LR", "mi"],
    ["my", "mi"],
    [["en-US", "en"], "mi"],
    [["de", "en-US"], "km"],
  ] as const)("reads distances for %s in %s", (locale, expected) => {
    expect(resolveDistanceUnit(locale as Locale)).toBe(expected);
  });
});

describe("t", () => {
  it("says it in the language asked for", () => {
    expect(t("loading", "cs")).toBe("Načítání");
    expect(t("loading", "en")).toBe("Loading");
  });

  it("falls back to English where a language is not one of ours", () => {
    expect(t("loading", "xx" as SimpleLocale)).toBe(defaultTranslations.en.loading);
  });

  it("takes an override, and gives it back only for the language it was given for", () => {
    translationsConfig.setOverrides({ cs: { loading: "Moment" } });

    expect(t("loading", "cs")).toBe("Moment");
    expect(t("loading", "en")).toBe("Loading");

    // Overrides only ever merge, so what was there before is put back the same way it was taken over.
    translationsConfig.setOverrides({ cs: { loading: defaultTranslations.cs.loading } });

    expect(t("loading", "cs")).toBe(defaultTranslations.cs.loading);
  });

  it("has every key in every language it offers", () => {
    const keys = Object.keys(defaultTranslations.en);
    const missing = Object.entries(defaultTranslations).flatMap(([locale, translations]) => keys.filter((key) => !(key in translations)).map((key) => `${locale}.${key}`));

    expect(missing).toEqual([]);
  });
});
