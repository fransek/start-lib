import config from "../app/config";
import type { Locale } from "../i18n/config";
import {
  DEFAULT_LOCALE,
  LOCALES,
  isLocale,
  localizePath,
} from "../i18n/config";

/** The part of a route's `head` context `seo` reads the page's URL from. */
export interface SeoContext {
  match: { pathname: string; context: { origin: string } };
}

export interface SeoOptions {
  /** The page's own title; the site's name is appended to it. */
  title: Record<Locale, string>;
  description: Record<Locale, string>;
  /** Keeps the page out of search results, for pages with nothing to index. */
  noindex?: boolean;
}

/** The absolute URL of a path within one locale's copy of the site. */
export function localizedUrl(origin: string, locale: Locale, path: string) {
  return `${origin}${localizePath(locale, path)}`;
}

/** Splits `/sv/todos` into its locale and the path every locale shares. */
function parsePathname(pathname: string) {
  const [, first = "", ...rest] = pathname.replace(/\/+$/, "").split("/");
  return {
    locale: isLocale(first) ? first : DEFAULT_LOCALE,
    path: `/${rest.join("/")}`,
  };
}

/**
 * Head tags for one page: title, description, Open Graph and Twitter cards
 * (with the config's `ogImage` where it has one), a canonical link, and an
 * `hreflang` alternate for every locale. Without the
 * canonical and alternates the `en` and `sv` copies of a page read as
 * duplicates of each other. Call it from a route's `head` with the context
 * `head` receives: the URL comes from the match, so it has no search params.
 */
export function seo(
  { match }: SeoContext,
  { noindex, ...translations }: SeoOptions,
) {
  const { origin } = match.context;
  const { locale, path } = parsePathname(match.pathname);
  // The pathname's locale rather than `getTranslation`'s, so the text always
  // agrees with the canonical URL emitted beside it.
  const title = `${translations.title[locale]} | ${config.name[locale]}`;
  const description = translations.description[locale];
  const url = localizedUrl(origin, locale, path);
  const image = config.ogImage && new URL(config.ogImage, origin).href;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      ...(noindex ? [{ name: "robots", content: "noindex" }] : []),
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: config.name[locale] },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      ...(image ? [{ property: "og:image", content: image }] : []),
      {
        name: "twitter:card",
        content: image ? "summary_large_image" : "summary",
      },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      ...(image ? [{ name: "twitter:image", content: image }] : []),
    ],
    links: [
      { rel: "canonical", href: url },
      ...LOCALES.map((other) => ({
        rel: "alternate",
        hrefLang: other,
        href: localizedUrl(origin, other, path),
      })),
      // What a visitor with no matching language should land on.
      {
        rel: "alternate",
        hrefLang: "x-default",
        href: localizedUrl(origin, DEFAULT_LOCALE, path),
      },
    ],
  };
}
