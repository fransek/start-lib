import config from "../app/config";
import type { Locale } from "../i18n/config";
import { otherLocales } from "../i18n/config";

/**
 * The page's `og:locale`, and an `og:locale:alternate` for every other locale,
 * for the root route's shell. Not part of `seo()`: a route's `head` keeps one
 * meta tag per `property`, which would leave a single alternate.
 */
export function OpenGraphLocales({ locale }: { locale: Locale }) {
  return (
    <>
      <meta property="og:locale" content={config.locales[locale].ogLocale} />
      {otherLocales(locale).map((other) => (
        <meta
          key={other}
          property="og:locale:alternate"
          content={config.locales[other].ogLocale}
        />
      ))}
    </>
  );
}
