import config from "../app/config";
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

export function buildRobots(origin: string) {
  return `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`;
}

// `s-maxage`, not `max-age`: the CDN only caches on the former, and it is the
// CDN that should answer crawlers. The body changes only on deploy.
const CACHE_CONTROL = "public, s-maxage=3600";

/**
 * The `GET` handler for `src/routes/sitemap[.]xml.ts`: the config's
 * `sitemapPaths` in every locale, at the origin the request was made to.
 */
export function sitemapHandler() {
  return new Response(buildSitemap(getOrigin(), config.sitemapPaths), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": CACHE_CONTROL,
    },
  });
}

/** The `GET` handler for `src/routes/robots[.]txt.ts`. */
export function robotsHandler() {
  return new Response(buildRobots(getOrigin()), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": CACHE_CONTROL,
    },
  });
}
