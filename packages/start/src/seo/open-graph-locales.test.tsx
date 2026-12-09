import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import config from "../app/config";
import { LOCALES } from "../i18n/config";
import { OpenGraphLocales } from "./open-graph-locales";

const tags = (locale: (typeof LOCALES)[number], property: string) =>
  [
    ...renderToStaticMarkup(<OpenGraphLocales locale={locale} />).matchAll(
      new RegExp(`<meta property="${property}" content="([^"]+)"/>`, "g"),
    ),
  ].map(([, content]) => content);

describe("OpenGraphLocales", () => {
  it.each(LOCALES)(
    "names %s and every other locale as an alternate",
    (locale) => {
      expect(tags(locale, "og:locale")).toEqual([
        config.locales[locale].ogLocale,
      ]);
      expect(tags(locale, "og:locale:alternate")).toEqual(
        LOCALES.map((other) => config.locales[other].ogLocale).filter(
          (ogLocale) => ogLocale !== config.locales[locale].ogLocale,
        ),
      );
    },
  );
});
