import { defineConfig } from "../src/config/config";

/**
 * What this application is, as opposed to the machinery under `src/lib` that
 * any application built from the template shares. A fork makes the template
 * its own here. The icons in `public/` are static files and have to be
 * replaced alongside.
 */
export default defineConfig({
  name: {
    en: "TanStack Start Template",
  },
  shortName: "Start",
  theme: {
    defaultMode: "auto",
    browserColor: { light: "#f8f8f8", dark: "#121212" },
  },
  manifest: {
    themeColor: "#121212",
    backgroundColor: "#090909",
  },
  locales: {
    en: { label: "English", ogLocale: "en_US" },
  },
  defaultLocale: "en",
  // The Hono app, including Better Auth, is mounted here.
  nonLocalizedPrefixes: ["/api"],
  sitemapPaths: ["/"],
  errorTypes: {
    PAYMENT_REQUIRED: { status: 402 },
    UPSTREAM_DOWN: { status: 503, severity: "CRITICAL", capture: false },
  },
});
