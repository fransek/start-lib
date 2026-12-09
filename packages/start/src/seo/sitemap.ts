import { LOCALES } from "../i18n/config";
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
