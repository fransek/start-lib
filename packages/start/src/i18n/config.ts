import config from "../app/config";

/** Declared in `start.config.ts`; see `locales` there. */
export type Locale = keyof typeof config.locales;

export const LOCALES = Object.keys(config.locales) as Locale[];

export const DEFAULT_LOCALE: Locale = config.defaultLocale;

export const LOCALE_COOKIE = "locale";

/** One year, in seconds. */
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function isLocale(value: unknown): value is Locale {
  return LOCALES.includes(value as Locale);
}

// The two below compare against `string` rather than `Locale` because in an
// application with a single locale `Locale` is one literal: `locale ===
// DEFAULT_LOCALE` is then always true, which ESLint rejects and which narrows
// the other branch to `never`.

/** Whether `locale` is the default locale, the one served without a prefix. */
export function isDefaultLocale(locale: string | undefined): boolean {
  return locale === DEFAULT_LOCALE;
}

/** Every supported locale except `locale`; empty with a single locale. */
export function otherLocales(locale: string): Locale[] {
  return LOCALES.filter((other) => other !== locale);
}

/**
 * Sent with every RPC call from the browser, whose own
 * paths carry no locale, so a response is in the language of the page that
 * made it rather than of whichever tab last set the cookie.
 */
export const LOCALE_HEADER = "x-locale";

// A list rather than "any dot", which would take a page at `/people/john.doe`
// or `/docs/v1.2` for a file.
const FILE_EXTENSION =
  /\.(?:txt|xml|json|webmanifest|ico|png|jpe?g|gif|webp|avif|svg|css|m?js|map|woff2?|ttf|otf|wasm|pdf)$/i;

/**
 * Whether a pathname belongs to the localized page tree, and so has a copy per
 * locale. The prefixes in `nonLocalizedPrefixes` and anything with a static
 * file's extension do not, and the locale middleware and rewrite leave them
 * alone.
 */
export function isLocalizedPath(pathname: string): boolean {
  const isNonLocalized = config.nonLocalizedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  return !isNonLocalized && !FILE_EXTENSION.test(pathname);
}

export function getPathLocale(pathname: string): Locale | undefined {
  const segment = pathname.split("/")[1];
  return isLocale(segment) ? segment : undefined;
}

/**
 * The public path of `path` in `locale`'s copy of the site. The default locale
 * has no prefix, so `/todos` stays `/todos` in it and becomes `/sv/todos` in
 * Swedish.
 */
export function localizePath(locale: Locale, path: string): string {
  if (isDefaultLocale(locale)) {
    return path;
  }
  return `/${locale}${path === "/" ? "" : path}`;
}

/** `pathname` without its locale prefix, if it has one: `/sv/people` is `/people`. */
export function stripPathLocale(pathname: string): string {
  const locale = getPathLocale(pathname);
  if (!locale) {
    return pathname;
  }
  return pathname.slice(locale.length + 1) || "/";
}
