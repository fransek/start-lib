---
"@fransek/start": minor
"@fransek/create-start": minor
---

Add `sitemapHandler({ paths })`, `robotsHandler({ disallow? })` and `manifestHandler({ icons, themeColor?, backgroundColor?, display? })` to `@fransek/start/seo`: `GET` handlers for an app's own `sitemap[.]xml`, `robots[.]txt` and `site[.]webmanifest` routes, so each route is a few lines. The manifest takes its name from the config. **Breaking:** `sitemapPaths` is removed from `defineConfig`; pass the paths to `sitemapHandler` instead.

Both templates now serve `/robots.txt`, `/sitemap.xml` and `/site.webmanifest`, and ship placeholder favicons and app icons in `public/`, linked from the root route. The full template's end-to-end suite requests every page the sitemap lists and every icon the manifest names.
