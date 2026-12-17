import { defineConfig } from "@fransek/start/config";

const config = defineConfig({
  name: { en: "Start app" },
  shortName: "Start app",
  theme: {
    defaultMode: "auto",
    browserColor: { light: "#f8f8f8", dark: "#121212" },
  },
  // Add a locale here, and its strings in `start.translations.ts`, to serve the
  // app in another language: each page already has a URL per locale.
  locales: { en: { label: "English", ogLocale: "en_US" } },
  defaultLocale: "en",
});

export default config;

declare module "@fransek/start/app/register" {
  interface Register {
    config: typeof config;
    appType: import("./src/server/app").AppType;
    dbSchema: typeof import("./src/db/schema");
    auth: typeof import("./src/start.auth").auth;
    authClient: typeof import("./src/start.auth-client").authClient;
  }
}
