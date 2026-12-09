import { start } from "@fransek/start/vite/plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [start(), tanstackStart(), viteReact()],
  // Read by `pnpm check:tree-shaking`, and not served.
  build: { sourcemap: "hidden" },
});
