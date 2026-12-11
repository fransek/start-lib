import type { Locale } from "./config";
import { DEFAULT_LOCALE, LOCALES, otherLocales } from "./config";

/**
 * A supported locale other than the default, for lib tests, which have to pass
 * whatever locales a fork declares in `start.config.ts`. `undefined` when it
 * declares one, so a case that needs two runs under `it.runIf(OTHER_LOCALE)`.
 */
export const [OTHER_LOCALE] = otherLocales(DEFAULT_LOCALE);

/** A translation set covering every supported locale, for lib tests. */
export function perLocale<T>(value: (locale: Locale) => T): Record<Locale, T> {
  return Object.fromEntries(
    LOCALES.map((locale) => [locale, value(locale)]),
  ) as Record<Locale, T>;
}
