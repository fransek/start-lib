import { defineConfig } from "@fransek/start/config";

const config = defineConfig({
  name: "Start app",
  shortName: "Start app",
  theme: {
    defaultMode: "auto",
    browserColor: { light: "#f8f8f8", dark: "#121212" },
  },
});

export default config;

declare module "@fransek/start/app/register" {
  interface Register {
    config: typeof config;
    appType: import("./src/server/app").AppType;
  }
}
