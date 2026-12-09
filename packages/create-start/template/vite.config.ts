import { start } from "@fransek/start/vite/plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  // Vite exposes only `VITE_` variables, and only to client code. The server
  // reads `DATABASE_URL` and the rest from `process.env`, so `.env` files are
  // loaded into it here; variables already set in the shell win.
  const env = loadEnv(mode, process.cwd(), "");
  for (const [key, value] of Object.entries(env)) {
    process.env[key] ??= value;
  }

  return {
    plugins: [start(), tanstackStart(), viteReact()],
  };
});
