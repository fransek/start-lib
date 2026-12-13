import config from "@fransek/start/app/config";
import { DEFAULT_LOCALE, isLocale } from "@fransek/start/i18n/config";
import { Outlet, createFileRoute, notFound } from "@tanstack/react-router";

export const Route = createFileRoute("/$locale")({
  beforeLoad: ({ params }) => {
    if (!isLocale(params.locale)) {
      throw notFound();
    }
  },
  // Only a fallback title, for pages that set none (a 404 among them).
  // Canonical and `hreflang` links are left to the pages' own `seo()`: set
  // here as well, they would be emitted twice.
  head: ({ params }) => ({
    meta: [
      {
        title:
          config.name[isLocale(params.locale) ? params.locale : DEFAULT_LOCALE],
      },
    ],
  }),
  component: Outlet,
});
