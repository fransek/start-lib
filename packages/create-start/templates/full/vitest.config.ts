import { start } from "@fransek/start/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // The package reads the app's config through virtual modules this plugin
  // resolves, so any test that reaches the package needs it.
  plugins: [start({ auth: true })],
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./vitest.setup.ts"],
    // The database client reads this on import. Nothing connects to it, so a
    // test that queries has to mock the client.
    env: { DATABASE_URL: "postgres://test:test@localhost:5432/test" },
  },
});
