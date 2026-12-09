import { describe, expect, it, vi } from "vitest";
import { LOCALES } from "./config";
import { resolveLocale } from "./resolve";
import { perLocale } from "./testing";
import { getLocale, getTranslation } from "./translation";

const translations = perLocale((locale) => ({ title: `To Do (${locale})` }));

describe("getTranslation", () => {
  it("picks the active locale’s translations", () => {
    for (const locale of LOCALES) {
      vi.mocked(resolveLocale).mockReturnValue(locale);

      expect(getTranslation(translations)).toBe(translations[locale]);
    }
  });
});

describe("getLocale", () => {
  it("is the locale resolver", () => {
    expect(getLocale).toBe(resolveLocale);
  });
});
