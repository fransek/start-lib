---
"@fransek/start": minor
"@fransek/create-start": minor
---

Add `sitemapHandler`, `robotsHandler` and `manifestHandler(options)` to `@fransek/start/seo`: `GET` handlers for an app's own `sitemap[.]xml`, `robots[.]txt` and `site[.]webmanifest` routes, so each route is three lines. The manifest takes its name from the config and its icons and colours as options. Both templates now serve `/robots.txt` and `/sitemap.xml`, and the full template's end-to-end suite requests every page the sitemap lists.
