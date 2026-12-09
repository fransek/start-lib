import type {
  BuiltInErrorType,
  CustomErrorStatusCode,
  ErrorSeverity,
} from "../error/types";

/** One of the application's own `AppError` types. */
export interface ErrorTypeConfig {
  /** The HTTP status it is served with. */
  status: CustomErrorStatusCode;
  /** Default: `WARNING` below 500, `ERROR` from 500 up. */
  severity?: ErrorSeverity;
  /** Whether it is sent to analytics by default. Default: from 500 up. */
  capture?: boolean;
}

export interface LocaleConfig {
  /** The locale's name in its own language, which is how a switcher lists it. */
  label: string;
  /** Its `og:locale` tag, which Open Graph wants as `language_TERRITORY`. */
  ogLocale: string;
}

/** `auto` follows the visitor's system setting. */
export type ThemeMode = "light" | "dark" | "auto";

export interface AppConfig<
  TLocale extends string,
  TErrorType extends string = never,
> {
  /** The site's name per locale: the fallback page title and title suffix. */
  name: Record<NoInfer<TLocale>, string>;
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
  /** Every supported locale. Adding one makes each incomplete translation set a type error. */
  locales: Record<TLocale, LocaleConfig>;
  /** Used when nothing better can be determined. */
  defaultLocale: NoInfer<TLocale>;
  /**
   * Path prefixes served outside the localized page tree, so they get no
   * locale prefix and no locale redirect: the API, and any server route a fork
   * adds outside it (a webhook, say). `/api/x` matches `/api`, `/apidocs` does
   * not.
   */
  nonLocalizedPrefixes: readonly `/${string}`[];
  /**
   * The pages `/sitemap.xml` lists, as paths without a locale prefix; each is
   * listed once per locale. Hand-kept rather than derived from the route tree,
   * because a route's path says nothing about whether a crawler should have it:
   * leave out what is `noindex` (sign-in, password reset) and what is unbounded
   * (one page per user). Nothing fails when a page is added and not listed
   * here; a path left behind by a removed page fails the end-to-end suite,
   * which requests every page the sitemap lists.
   */
  sitemapPaths: readonly `/${string}`[];
  /**
   * `AppError` types of the application's own, beside the built-in ones, as
   * `SCREAMING_SNAKE_CASE` keys. Each is on `AppError.Type`, and its message
   * comes from `errors` in the translations, falling back to `default`. A key
   * that is already a built-in type is a type error.
   *
   * @example
   * errorTypes: { PAYMENT_REQUIRED: { status: 402 } }
   */
  errorTypes?: Record<TErrorType, ErrorTypeConfig> &
    Partial<Record<BuiltInErrorType, never>>;
}

/**
 * Types the application's `app.config.ts`. The locales are inferred from the
 * keys of `locales` alone, so every other per-locale value has to cover
 * exactly those.
 */
export function defineConfig<
  const TLocale extends string,
  const TErrorType extends string = never,
>(config: AppConfig<TLocale, TErrorType>) {
  return config;
}
