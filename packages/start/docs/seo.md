# SEO

`@fransek/start/seo`

Head tags for each page, with a canonical URL and an `hreflang` alternate per
locale, plus the sitemap, robots.txt and web app manifest.

## Setup

Put the request's origin on the router context in the root route, since
`seo()` reads it from there, and render the Open Graph locale tags in the
shell:

```tsx
// src/routes/__root.tsx
import { OpenGraphLocales, getOrigin } from "@fransek/start/seo";

export const Route = createRootRoute({
  beforeLoad: () => ({ origin: getOrigin() }),
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: ReactNode }) {
  const locale = useLocale();
  return (
    <html lang={locale}>
      <head>
        <OpenGraphLocales locale={locale} />
        <HeadContent />
      </head>
      {/* … */}
    </html>
  );
}
```

`OpenGraphLocales` is rendered in the shell rather than returned from `head`,
because a route's `head` keeps one meta tag per `property`, which would leave
a single alternate.

## Per page

```ts
import { seo } from "@fransek/start/seo";

export const Route = createFileRoute("/$locale/todos")({
  head: (ctx) =>
    seo(ctx, {
      title: { en: "Todos", sv: "Att göra" },
      description: { en: "What is left to do.", sv: "Det som är kvar." },
    }),
});
```

`seo(ctx, { title, description, noindex? })` returns the route's `meta` and
`links`:

- the title, with the config's `name` appended (`Todos | My app`), and the
  description;
- Open Graph and Twitter card tags, with the config's `ogImage` when it has
  one;
- `robots: noindex` when `noindex` is set, for pages with nothing to index
  (sign-in, password reset);
- a canonical link, an `hreflang` alternate for every locale and an
  `x-default`, so the copies of a page in each locale do not read as
  duplicates.

The URL comes from the route match, so it never carries search params.

## Sitemap, robots.txt and the web app manifest

Each is a server route of the application's own, which hands its `GET` to a
handler from the package; both templates ship all three. Each handler takes
its options when the route is declared:

```ts
// src/routes/sitemap[.]xml.ts
import { sitemapHandler } from "@fransek/start/seo";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/sitemap.xml")({
  server: { handlers: { GET: sitemapHandler({ paths: ["/", "/about"] }) } },
});
```

- `sitemapHandler({ paths })`: one entry per locale per path, at the origin
  the request was made to, each listing every locale as an alternate, which
  Google requires to be reciprocal. List the paths without a locale prefix,
  and leave out what is `noindex` and what is unbounded (one page per user). The full template's `e2e/seo.spec.ts` requests every page it lists, so
  a page removed without its entry fails there.
- `robotsHandler({ disallow? })`: allows everything but the `disallow`
  prefixes (default `["/api/"]`), and points at `/sitemap.xml`. Serve it from `src/routes/robots[.]txt.ts`.
- `manifestHandler(options)`: the web app manifest, for
  `src/routes/site[.]webmanifest.ts`. The name and short name come from the
  config, in the default locale, since an installed app keeps one name. The
  icons are the application's own files in `public/`, so it passes them:

  ```ts
  GET: manifestHandler({
    icons: [
      { src: "/web-app-manifest-192x192.png", sizes: "192x192" },
      { src: "/web-app-manifest-512x512.png", sizes: "512x512" },
      { src: "/web-app-manifest-512x512.png", sizes: "512x512", purpose: "maskable" },
    ],
  }),
  ```

  `themeColor` defaults to the config's `theme.browserColor` for its
  `defaultMode` (light when that is `auto`), `backgroundColor` to `themeColor`
  and `display` to `standalone`. Link it from the root route's head with
  `{ rel: "manifest", href: "/site.webmanifest" }`. The templates ship
  placeholder icons in `public/`, with the favicon links beside it.

All three answer with `Cache-Control: public, s-maxage=3600`, so the CDN
answers crawlers and the body changes only on deploy. `buildSitemap(origin,
paths)`, `buildRobots(origin, options)` and `buildManifest(options)` return the bodies,
for an application that serves them differently.

The paths have a file extension, so the [locale middleware](i18n.md#how-urls-work)
leaves them alone without listing them in `nonLocalizedPrefixes`.

## Origins and URLs

- `getOrigin()`: the origin the page was requested from. On the server it is
  rebuilt from the forwarded host and proto behind a proxy; in the browser it
  is `window.location.origin`. Read from the request, not configured, so a
  preview deployment canonicalizes to itself.
- `localizedUrl(origin, locale, path)`: the absolute URL of a path in one
  locale's copy of the site.
- `originFromRequest(request)`: what the request context's origin is derived
  from.
