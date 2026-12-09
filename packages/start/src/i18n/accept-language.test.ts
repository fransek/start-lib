import { describe, expect, it } from "vitest";
import { matchAcceptLanguage } from "./accept-language";
import { DEFAULT_LOCALE, LOCALES } from "./config";
import { OTHER_LOCALE } from "./testing";

// `xx` and `yy` stand for languages the application does not support.
describe("matchAcceptLanguage", () => {
  it("returns undefined without a header", () => {
    expect(matchAcceptLanguage(undefined)).toBeUndefined();
    expect(matchAcceptLanguage(null)).toBeUndefined();
    expect(matchAcceptLanguage("")).toBeUndefined();
  });

  it("matches a supported locale", () => {
    for (const locale of LOCALES) {
      expect(matchAcceptLanguage(locale)).toBe(locale);
    }
  });

  it("matches on the primary subtag", () => {
    expect(matchAcceptLanguage(`${DEFAULT_LOCALE}-ZZ`)).toBe(DEFAULT_LOCALE);
    expect(matchAcceptLanguage(`${DEFAULT_LOCALE}-ZZ,${DEFAULT_LOCALE}`)).toBe(
      DEFAULT_LOCALE,
    );
  });

  it("is case insensitive", () => {
    expect(matchAcceptLanguage(`${DEFAULT_LOCALE.toUpperCase()}-ZZ`)).toBe(
      DEFAULT_LOCALE,
    );
  });

  it.runIf(OTHER_LOCALE)("prefers the highest quality supported locale", () => {
    expect(
      matchAcceptLanguage(`${DEFAULT_LOCALE};q=0.3,${OTHER_LOCALE};q=0.9`),
    ).toBe(OTHER_LOCALE);
    expect(
      matchAcceptLanguage(`${OTHER_LOCALE};q=0.2,${DEFAULT_LOCALE};q=0.8`),
    ).toBe(DEFAULT_LOCALE);
  });

  it.runIf(OTHER_LOCALE)("keeps header order when qualities are equal", () => {
    expect(matchAcceptLanguage(`${OTHER_LOCALE},${DEFAULT_LOCALE}`)).toBe(
      OTHER_LOCALE,
    );
    expect(matchAcceptLanguage(`${DEFAULT_LOCALE},${OTHER_LOCALE}`)).toBe(
      DEFAULT_LOCALE,
    );
  });

  it("skips unsupported locales", () => {
    expect(matchAcceptLanguage(`xx-ZZ,xx;q=0.9,${DEFAULT_LOCALE};q=0.5`)).toBe(
      DEFAULT_LOCALE,
    );
  });

  it("ignores entries the client explicitly refuses", () => {
    expect(matchAcceptLanguage(`${DEFAULT_LOCALE};q=0`)).toBeUndefined();
  });

  it.runIf(OTHER_LOCALE)("moves on past a refused locale", () => {
    expect(
      matchAcceptLanguage(`${OTHER_LOCALE};q=0,${DEFAULT_LOCALE};q=0.5`),
    ).toBe(DEFAULT_LOCALE);
  });

  it("returns undefined when nothing is supported", () => {
    expect(matchAcceptLanguage("xx,yy-ZZ")).toBeUndefined();
  });

  it("lets the wildcard fall through to the default", () => {
    expect(matchAcceptLanguage("*")).toBeUndefined();
    expect(matchAcceptLanguage(`xx,*,${DEFAULT_LOCALE}`)).toBeUndefined();
  });

  it("tolerates whitespace around entries and parameters", () => {
    expect(matchAcceptLanguage(` xx ;q=0.9 , ${DEFAULT_LOCALE} ; q=0.8 `)).toBe(
      DEFAULT_LOCALE,
    );
  });

  describe("with locales that carry a region or script", () => {
    const locales = ["en", "pt-BR", "zh-Hant", "zh-Hans"];

    it("matches whatever the case", () => {
      expect(matchAcceptLanguage("pt-BR,pt;q=0.9", locales)).toBe("pt-BR");
      expect(matchAcceptLanguage("PT-br", locales)).toBe("pt-BR");
    });

    it("matches a bare or other-region tag to a locale of that language", () => {
      expect(matchAcceptLanguage("pt", locales)).toBe("pt-BR");
      expect(matchAcceptLanguage("pt-PT", locales)).toBe("pt-BR");
    });

    it("drops subtags from the end before falling back to the language", () => {
      expect(matchAcceptLanguage("zh-Hans-CN", locales)).toBe("zh-Hans");
      expect(matchAcceptLanguage("zh-Hant-TW", locales)).toBe("zh-Hant");
    });

    it("takes the first declared locale of a language for a bare tag", () => {
      expect(matchAcceptLanguage("zh", locales)).toBe("zh-Hant");
    });

    it("falls back per entry, so a higher-ranked language still wins", () => {
      expect(matchAcceptLanguage("pt-PT,en;q=0.8", locales)).toBe("pt-BR");
    });

    it("prefers an exact match in a later entry over nothing", () => {
      expect(matchAcceptLanguage("xx,zh-hans;q=0.5", locales)).toBe("zh-Hans");
    });
  });
});
