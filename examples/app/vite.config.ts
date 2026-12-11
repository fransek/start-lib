import { start } from "@fransek/start/vite/plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  // Every optional feature on, so the example exercises all of the package.
  plugins: [
    start({
      auth: true,
      analytics: true,
      components: { Loading: "src/components/loading.tsx" },
    }),
    tanstackStart(),
    viteReact(),
  ],
  // Read by `pnpm check:tree-shaking`, and not served.
  build: { sourcemap: "hidden" },
});
