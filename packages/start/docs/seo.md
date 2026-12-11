# SEO

`@fransek/start/seo`

Head tags for each page, with a canonical URL and an `hreflang` alternate per
locale, plus the sitemap and robots.txt.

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

## Sitemap and robots.txt

```ts
// src/routes/sitemap[.]xml.ts
import config from "@fransek/start/app/config";
import { buildSitemap, getOrigin } from "@fransek/start/seo";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () =>
        new Response(buildSitemap(getOrigin(), config.sitemapPaths), {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            // The body only changes on deploy; let the CDN answer crawlers.
            "Cache-Control": "public, s-maxage=3600",
          },
        }),
    },
  },
});
```

- `buildSitemap(origin, paths)`: one entry per locale per path, each listing
  every locale as an alternate, which Google requires to be reciprocal. List
  the paths in the config's `sitemapPaths`, without a locale prefix. Leave out
  what is `noindex` and what is unbounded (one page per user).
- `buildRobots(origin)`: allows everything but `/api/`, and points at
  `/sitemap.xml`. Serve it from `src/routes/robots[.]txt.ts` the same way, as
  `text/plain`.

Both paths have a file extension, so the [locale middleware](i18n.md#how-urls-work)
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
