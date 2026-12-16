import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const fixture = (file: string) =>
  fileURLToPath(new URL(`./test/${file}`, import.meta.url));

export default defineConfig({
  resolve: {
    // What the Vite plugin resolves to an application's own files.
    alias: {
      "virtual:@fransek/start/auth-plugins": fixture("start.auth.ts"),
      "virtual:@fransek/start/auth-client-plugins": fixture(
        "start.auth-client.ts",
      ),
      "virtual:@fransek/start/config": fixture("start.config.ts"),
      "virtual:@fransek/start/translations": fixture("start.translations.ts"),
      "virtual:@fransek/start/db-schema": fixture("db-schema.ts"),
      "virtual:@fransek/start/features": fixture("features.ts"),
      "virtual:@fransek/start/server-features": fixture("server-features.ts"),
      "virtual:@fransek/start/enabled-features": fixture("enabled-features.ts"),
      "virtual:@fransek/start/components": fixture("start.components.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./vitest.setup.ts"],
    // Vitest empties stylesheets by default; the email theme is read from this
    // one's text.
    css: { include: [/@fransek\/ui\/.*theme\.css/] },
    // `env/server` validates on import, and `db/db` is imported around fake
    // clients. Nothing connects to it.
    env: { DATABASE_URL: "postgres://test:test@localhost:5432/test" },
  },
});
