import { start } from "@fransek/start/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // The package reads the app's config through virtual modules this plugin
  // resolves, so any test that reaches the package needs it.
  plugins: [start()],
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./vitest.setup.ts"],
  },
});
