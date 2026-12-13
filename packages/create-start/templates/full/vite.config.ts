import { start } from "@fransek/start/vite";
import babel from "@rolldown/plugin-babel";
import { devtools } from "@tanstack/devtools-vite";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  // Vite exposes only `VITE_` variables, and only to client code. The server
  // reads the rest from `process.env`, so `.env` files are loaded into it
  // here; variables already set in the shell win.
  const env = loadEnv(mode, process.cwd(), "");
  for (const [key, value] of Object.entries(env)) {
    process.env[key] ??= value;
  }

  return {
    // Analytics is wired up, and on in any build that has a PostHog key: see
    // `.env.example`.
    plugins: [
      devtools(),
      start({ auth: true }),
      tailwindcss(),
      tanstackStart(),
      nitro(),
      viteReact(),
      babel({ presets: [reactCompilerPreset()] }),
    ],
  };
});
