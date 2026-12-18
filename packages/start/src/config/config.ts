export interface LocaleConfig {
  /** The locale's name in its own language, which is how a switcher lists it. */
  label: string;
  /** Its `og:locale` tag, which Open Graph wants as `language_TERRITORY`. */
  ogLocale: string;
}

/** `auto` follows the visitor's system setting. */
export type ThemeMode = "light" | "dark" | "auto";

/**
 * What an application writes in `start.config.ts`. Everything about locales is
 * optional: an application without i18n leaves it out and gets a single
 * locale, `en`.
 */
export interface AppConfigInput<TLocale extends string> {
  /**
   * The site's name: the fallback page title and title suffix. One string for
   * every locale, or one per locale.
   */
  name: string | Record<NoInfer<TLocale>, string>;
  /** The short form the header shows as its wordmark. */
  shortName: string;
  /**
   * How the site looks in a browser. The colours the page itself is drawn in
   * are the stylesheet's, from `@fransek/ui`, not set here.
   */
  theme: {
    /** The mode a visitor gets until they pick one in the header. */
    defaultMode: ThemeMode;
    /**
     * The colour browsers paint their own UI around the page in (the address
     * bar, a tab strip, a mobile status bar), per scheme: the `theme-color`
     * meta tags.
     */
    browserColor: { light: string; dark: string };
  };
  /**
   * The picture a shared link shows, as a path under `public/` or an absolute
   * URL; 1200×630 suits most sites that render one. Without it a link preview
   * has no image.
   */
  ogImage?: string;
  /**
   * Every supported locale. Adding one makes each incomplete translation set a
   * type error. Default: English alone, `{ en: { label: "English", ogLocale:
   * "en_US" } }`.
   */
  locales?: Record<TLocale, LocaleConfig>;
  /** Used when nothing better can be determined. Default: the first of `locales`. */
  defaultLocale?: NoInfer<TLocale>;
  /**
   * Path prefixes served outside the localized page tree besides `/api`, which
   * is always exempt: any server route the application adds outside it (a
   * webhook, say). They get no locale prefix and no locale redirect. `/api/x`
   * matches `/api`, `/apidocs` does not.
   */
  nonLocalizedPrefixes?: readonly `/${string}`[];
  /** How the browser SDK behaves when analytics is on. */
  analytics?: {
    /**
     * Hold browser analytics until the visitor answers a consent prompt the
     * application shows. Until then PostHog captures nothing and stores
     * nothing; after `setAnalyticsConsent(true)` it works as usual, and after
     * `setAnalyticsConsent(false)` it captures without cookies or storage
     * (PostHog's `cookieless_mode: "on_reject"`, which has to be enabled in
     * the PostHog project's settings too). Default: `false`, capture from the
     * first page view.
     */
    requireConsent?: boolean;
  };
}

/** The application's config with every default filled in, as the package reads it. */
export interface AppConfig<TLocale extends string> extends Omit<
  AppConfigInput<TLocale>,
  "name" | "locales" | "defaultLocale" | "nonLocalizedPrefixes"
> {
  name: Record<TLocale, string>;
  locales: Record<TLocale, LocaleConfig>;
  defaultLocale: TLocale;
  /** `/api` followed by the application's own prefixes. */
  nonLocalizedPrefixes: readonly `/${string}`[];
}

// The package mounts its controllers and Better Auth under it, so an
// application listing its own prefixes must not lose it.
const API_PREFIX = "/api";

const DEFAULT_LOCALES = { en: { label: "English", ogLocale: "en_US" } };

/**
 * Types the application's `start.config.ts` and fills in its defaults. The
 * locales are inferred from the keys of `locales` alone, so every other
 * per-locale value has to cover exactly those; without `locales` the one
 * locale is `en`.
 */
export function defineConfig<const TLocale extends string = "en">(
  input: AppConfigInput<TLocale>,
): AppConfig<TLocale> {
  // Only reachable without `locales`, where `TLocale` is its default, "en".
  const locales =
    input.locales ?? (DEFAULT_LOCALES as Record<TLocale, LocaleConfig>);
  const keys = Object.keys(locales) as TLocale[];
  const name =
    typeof input.name === "string"
      ? (Object.fromEntries(
          keys.map((locale) => [locale, input.name]),
        ) as Record<TLocale, string>)
      : input.name;
  return {
    ...input,
    name,
    locales,
    defaultLocale: input.defaultLocale ?? keys[0],
    nonLocalizedPrefixes: [
      API_PREFIX,
      ...(input.nonLocalizedPrefixes ?? []).filter(
        (prefix) => prefix !== API_PREFIX,
      ),
    ],
  };
}
