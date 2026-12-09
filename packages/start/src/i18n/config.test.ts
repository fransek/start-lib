import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOCALE,
  LOCALES,
  getPathLocale,
  isDefaultLocale,
  isLocale,
  isLocalizedPath,
  localizePath,
  otherLocales,
  stripPathLocale,
} from "./config";
import { OTHER_LOCALE } from "./testing";

describe("isLocale", () => {
  it("accepts a supported locale", () => {
    for (const locale of LOCALES) {
      expect(isLocale(locale)).toBe(true);
    }
  });

  it("rejects anything else", () => {
    expect(isLocale("xx")).toBe(false);
    expect(isLocale(DEFAULT_LOCALE.toUpperCase())).toBe(false);
    expect(isLocale("")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
    expect(isLocale(null)).toBe(false);
    expect(isLocale(1)).toBe(false);
  });
});

describe("isDefaultLocale", () => {
  it("is true only for the default locale", () => {
    expect(isDefaultLocale(DEFAULT_LOCALE)).toBe(true);
    expect(isDefaultLocale(undefined)).toBe(false);
    expect(isDefaultLocale("xx")).toBe(false);
  });

  it.runIf(OTHER_LOCALE)("is false for another supported locale", () => {
    expect(isDefaultLocale(OTHER_LOCALE)).toBe(false);
  });
});

describe("otherLocales", () => {
  it("lists every supported locale but the one given", () => {
    for (const locale of LOCALES) {
      const others = otherLocales(locale);
      expect(others).toHaveLength(LOCALES.length - 1);
      expect(others).not.toContain(locale);
    }
  });
});

describe("isLocalizedPath", () => {
  it("is true for page routes", () => {
    expect(isLocalizedPath("/")).toBe(true);
    expect(isLocalizedPath("/about")).toBe(true);
    expect(isLocalizedPath("/en/demo/posthog")).toBe(true);
  });

  it("is false for API routes", () => {
    expect(isLocalizedPath("/api")).toBe(false);
    expect(isLocalizedPath("/api/todo")).toBe(false);
  });

  it("is true for a page whose path merely starts with a reserved word", () => {
    expect(isLocalizedPath("/apidocs")).toBe(true);
  });

  it("is false for anything that looks like a static file", () => {
    expect(isLocalizedPath("/favicon.ico")).toBe(false);
    expect(isLocalizedPath("/assets/app.css")).toBe(false);
  });

  it("only looks at the last segment for a file extension", () => {
    expect(isLocalizedPath("/v1.0/about")).toBe(true);
  });

  it("is true for a page whose last segment has a dot but no file extension", () => {
    expect(isLocalizedPath("/people/john.doe")).toBe(true);
    expect(isLocalizedPath("/docs/v1.2")).toBe(true);
  });

  it("is false for server routes with an extension", () => {
    expect(isLocalizedPath("/robots.txt")).toBe(false);
    expect(isLocalizedPath("/sitemap.xml")).toBe(false);
    expect(isLocalizedPath("/site.webmanifest")).toBe(false);
  });
});

describe("getPathLocale", () => {
  it("returns the locale prefix of a path", () => {
    for (const locale of LOCALES) {
      expect(getPathLocale(`/${locale}`)).toBe(locale);
      expect(getPathLocale(`/${locale}/about`)).toBe(locale);
    }
  });

  it("returns undefined when the path has no locale prefix", () => {
    expect(getPathLocale("/")).toBeUndefined();
    expect(getPathLocale("/about")).toBeUndefined();
    expect(getPathLocale("/xx/about")).toBeUndefined();
  });

  it("does not treat a locale in a later segment as a prefix", () => {
    expect(getPathLocale(`/about/${DEFAULT_LOCALE}`)).toBeUndefined();
  });
});

describe("localizePath", () => {
  it("leaves the default locale's paths unprefixed", () => {
    expect(localizePath(DEFAULT_LOCALE, "/")).toBe("/");
    expect(localizePath(DEFAULT_LOCALE, "/people")).toBe("/people");
  });

  it.runIf(OTHER_LOCALE)("prefixes every other locale", () => {
    expect(localizePath(OTHER_LOCALE, "/people")).toBe(
      `/${OTHER_LOCALE}/people`,
    );
  });

  it.runIf(OTHER_LOCALE)(
    "gives another locale's home page no trailing slash",
    () => {
      expect(localizePath(OTHER_LOCALE, "/")).toBe(`/${OTHER_LOCALE}`);
    },
  );
});

describe("stripPathLocale", () => {
  it("removes the locale prefix", () => {
    for (const locale of LOCALES) {
      expect(stripPathLocale(`/${locale}/people`)).toBe("/people");
      expect(stripPathLocale(`/${locale}/people/1`)).toBe("/people/1");
    }
  });

  it("turns a locale's home page into the root", () => {
    for (const locale of LOCALES) {
      expect(stripPathLocale(`/${locale}`)).toBe("/");
      expect(stripPathLocale(`/${locale}/`)).toBe("/");
    }
  });

  it("leaves a path without a prefix alone", () => {
    expect(stripPathLocale("/people")).toBe("/people");
    expect(stripPathLocale("/xx/people")).toBe("/xx/people");
  });
});
