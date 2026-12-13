import { sitemapHandler } from "@fransek/start/seo";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/sitemap.xml")({
  server: { handlers: { GET: sitemapHandler } },
});
