import { useParams } from "@tanstack/react-router";
import type { Locale } from "./config";
import { DEFAULT_LOCALE, isLocale } from "./config";
import type { Formatters } from "./format";
import { getFormatters } from "./format";

/**
 * The active locale, from the `$locale` route param. Works anywhere inside the
 * router, including the header and footer, which the root shell renders outside
 * the `/$locale` route.
 */
export function useLocale(): Locale {
  const { locale } = useParams({ strict: false });
  return isLocale(locale) ? locale : DEFAULT_LOCALE;
}

/**
 * The strings for the active locale. Declare the base locale's object first and
 * type the others against it, so a missing or misspelled key is a type error;
 * outside React, use `getTranslation` instead.
 *
 * @example
 * // lib/translations.ts
 * const en = { title: "Todos", empty: "Nothing to do yet." };
 * const sv: typeof en = { title: "Anteckningar", empty: "Inga anteckningar än." };
 *
 * export const translations = { en, sv };
 * export const useTodosTranslations = () => useTranslation(translations);
 */
export function useTranslation<T>(translations: Record<Locale, T>): T {
  return translations[useLocale()];
}

/** `getFormatters` for the active locale. */
export function useFormatters(): Formatters {
  return getFormatters(useLocale());
}
