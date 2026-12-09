import type { Locale } from "./config";
import { resolveLocale } from "./resolve";

/** The active locale, for code that runs outside of the router. */
export const getLocale = resolveLocale;

/**
 * For code outside the router: server functions, class components, and anything
 * that must keep working when the router itself has failed. Inside components,
 * use `useTranslation`.
 */
export function getTranslation<T>(translations: Record<Locale, T>): T {
  return translations[getLocale()];
}
