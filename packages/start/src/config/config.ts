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
   * The installed app, as the web app manifest describes it. Each field takes
   * one colour, since a manifest cannot follow the scheme; once the page has
   * loaded, `theme.browserColor` takes over.
   */
  manifest: {
    /** The title bar and task switcher colour: `theme_color`. */
    themeColor: string;
    /** The splash screen shown while the app starts: `background_color`. */
    backgroundColor: string;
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
   * Path prefixes served outside the localized page tree, so they get no
   * locale prefix and no locale redirect: the API, and any server route a fork
   * adds outside it (a webhook, say). `/api/x` matches `/api`, `/apidocs` does
   * not. Default: `["/api"]`.
   */
  nonLocalizedPrefixes?: readonly `/${string}`[];
  /**
   * The pages `/sitemap.xml` lists, as paths without a locale prefix; each is
   * listed once per locale. Hand-kept rather than derived from the route tree,
   * because a route's path says nothing about whether a crawler should have it:
   * leave out what is `noindex` (sign-in, password reset) and what is unbounded
   * (one page per user). Nothing fails when a page is added and not listed
   * here; a path left behind by a removed page fails the end-to-end suite,
   * which requests every page the sitemap lists. Default: `["/"]`.
   */
  sitemapPaths?: readonly `/${string}`[];
}

/** The application's config with every default filled in, as the package reads it. */
export interface AppConfig<TLocale extends string>
  extends Omit<
    AppConfigInput<TLocale>,
    | "name"
    | "locales"
    | "defaultLocale"
    | "nonLocalizedPrefixes"
    | "sitemapPaths"
  > {
  name: Record<TLocale, string>;
  locales: Record<TLocale, LocaleConfig>;
  defaultLocale: TLocale;
  nonLocalizedPrefixes: readonly `/${string}`[];
  sitemapPaths: readonly `/${string}`[];
}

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
    nonLocalizedPrefixes: input.nonLocalizedPrefixes ?? ["/api"],
    sitemapPaths: input.sitemapPaths ?? ["/"],
  };
}
