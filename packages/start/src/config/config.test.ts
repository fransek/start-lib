import { describe, expect, expectTypeOf, it } from "vitest";
import { defineConfig } from "./config";

const base = {
  shortName: "App",
  theme: {
    defaultMode: "auto",
    browserColor: { light: "#fff", dark: "#000" },
  },
} as const;

describe("defineConfig", () => {
  it("gives an application without i18n one locale, English", () => {
    const config = defineConfig({ ...base, name: "App" });

    expect(config.locales).toEqual({
      en: { label: "English", ogLocale: "en_US" },
    });
    expect(config.defaultLocale).toBe("en");
    expect(config.name).toEqual({ en: "App" });
    expect(config.nonLocalizedPrefixes).toEqual(["/api"]);
    expectTypeOf(config.defaultLocale).toEqualTypeOf<"en">();
  });

  it("defaults to the first locale, and repeats one name for each", () => {
    const config = defineConfig({
      ...base,
      name: "App",
      locales: {
        sv: { label: "Svenska", ogLocale: "sv_SE" },
        en: { label: "English", ogLocale: "en_US" },
      },
    });

    expect(config.defaultLocale).toBe("sv");
    expect(config.name).toEqual({ sv: "App", en: "App" });
    expectTypeOf(config.defaultLocale).toEqualTypeOf<"sv" | "en">();
  });

  it("keeps what the application sets", () => {
    const config = defineConfig({
      ...base,
      name: { en: "App", sv: "Appen" },
      locales: {
        en: { label: "English", ogLocale: "en_US" },
        sv: { label: "Svenska", ogLocale: "sv_SE" },
      },
      defaultLocale: "sv",
    });

    expect(config.defaultLocale).toBe("sv");
    expect(config.name).toEqual({ en: "App", sv: "Appen" });
  });

  it("adds the application's prefixes to /api rather than replacing it", () => {
    const config = defineConfig({
      ...base,
      name: "App",
      nonLocalizedPrefixes: ["/webhooks"],
    });

    expect(config.nonLocalizedPrefixes).toEqual(["/api", "/webhooks"]);
  });

  it("lists /api once when the application lists it too", () => {
    const config = defineConfig({
      ...base,
      name: "App",
      nonLocalizedPrefixes: ["/api", "/webhooks"],
    });

    expect(config.nonLocalizedPrefixes).toEqual(["/api", "/webhooks"]);
  });

  it("keeps the analytics options", () => {
    const config = defineConfig({
      ...base,
      name: "App",
      analytics: { requireConsent: true },
    });

    expect(config.analytics).toEqual({ requireConsent: true });
  });

  it("requires a name for every locale when given one per locale", () => {
    defineConfig({
      ...base,
      // @ts-expect-error: `sv` has no name.
      name: { en: "App" },
      locales: {
        en: { label: "English", ogLocale: "en_US" },
        sv: { label: "Svenska", ogLocale: "sv_SE" },
      },
    });
  });
});
