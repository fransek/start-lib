import { sitemapHandler } from "@fransek/start/seo";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      // The public pages, without a locale prefix. Leave out what is `noindex`
      // (sign-in) and what is unbounded (one page per user).
      GET: sitemapHandler({ paths: ["/"] }),
    },
  },
});
