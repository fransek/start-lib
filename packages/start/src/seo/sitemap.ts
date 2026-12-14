import { LOCALES } from "../i18n/config";
import { getOrigin } from "./origin";
import { localizedUrl } from "./seo";

const escapeXml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * A sitemap with one entry per locale per path, each listing all of its
 * siblings as alternates: Google requires alternates to be reciprocal, so every
 * locale's entry has to name every locale, itself included.
 */
export function buildSitemap(origin: string, paths: readonly string[]) {
  const urls = paths.flatMap((path) => {
    const alternates = LOCALES.map(
      (locale) =>
        `<xhtml:link rel="alternate" hreflang="${locale}" href="${escapeXml(localizedUrl(origin, locale, path))}"/>`,
    ).join("");
    return LOCALES.map(
      (locale) =>
        `<url><loc>${escapeXml(localizedUrl(origin, locale, path))}</loc>${alternates}</url>`,
    );
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join("")}</urlset>\n`;
}

export interface RobotsOptions {
  /** Path prefixes crawlers are asked to skip. Default: `["/api/"]`. */
  disallow?: readonly string[];
}

export function buildRobots(
  origin: string,
  { disallow = ["/api/"] }: RobotsOptions = {},
) {
  const rules = disallow.map((path) => `Disallow: ${path}\n`).join("");
  return `User-agent: *\nAllow: /\n${rules}\nSitemap: ${origin}/sitemap.xml\n`;
}

// `s-maxage`, not `max-age`: the CDN only caches on the former, and it is the
// CDN that should answer crawlers. The body changes only on deploy.
const CACHE_CONTROL = "public, s-maxage=3600";

export interface SitemapOptions {
  /**
   * The pages to list, as paths without a locale prefix; each is listed once
   * per locale. Hand-kept rather than derived from the route tree, because a
   * route's path says nothing about whether a crawler should have it: leave
   * out what is `noindex` (sign-in, password reset) and what is unbounded (one
   * page per user).
   */
  paths: readonly `/${string}`[];
}

/**
 * A `GET` handler for `src/routes/sitemap[.]xml.ts`: the given paths in every
 * locale, at the origin the request was made to.
 */
export function sitemapHandler({ paths }: SitemapOptions) {
  return () =>
    new Response(buildSitemap(getOrigin(), paths), {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": CACHE_CONTROL,
      },
    });
}

/** A `GET` handler for `src/routes/robots[.]txt.ts`. */
export function robotsHandler(options: RobotsOptions = {}) {
  return () =>
    new Response(buildRobots(getOrigin(), options), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": CACHE_CONTROL,
      },
    });
}
