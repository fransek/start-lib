import { defineConfig } from "@fransek/start/config/config";

const config = defineConfig({
  name: { en: "Example app" },
  shortName: "Example",
  theme: {
    defaultMode: "auto",
    browserColor: { light: "#f8f8f8", dark: "#121212" },
  },
  manifest: { themeColor: "#121212", backgroundColor: "#090909" },
  locales: { en: { label: "English", ogLocale: "en_US" } },
  defaultLocale: "en",
  nonLocalizedPrefixes: ["/api"],
  sitemapPaths: ["/"],
  errorTypes: {
    PAYMENT_REQUIRED: { status: 402 },
  },
});

export default config;

declare module "@fransek/start/app/register" {
  interface Register {
    config: typeof config;
    appType: import("./src/server/app").AppType;
    dbSchema: typeof import("./src/db/schema");
  }
}
