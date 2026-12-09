import path from "node:path";
import type { Plugin } from "vite";

export interface StartPluginOptions {
  /** The application's config, built with `defineConfig`. Default: `app.config.ts`. */
  config?: string;
  /** The application's `translations` for the package's own strings. Default: `app.translations.ts`. */
  translations?: string;
  /** The application's Drizzle schema module. Default: `src/db/schema.ts`. */
  dbSchema?: string;
}

const PACKAGE = "@fransek/start";

/**
 * Connects the package to the application's own files: its config,
 * translations and database schema, each read by the package through a
 * virtual module that this resolves. Paths are relative to the Vite root.
 *
 * Add it before `tanstackStart()`. Their types are registered separately,
 * through `Register` in `@fransek/start/app/register`.
 */
export function start(options: StartPluginOptions = {}): Plugin {
  const files: Record<string, string> = {
    [`virtual:${PACKAGE}/config`]: options.config ?? "app.config.ts",
    [`virtual:${PACKAGE}/translations`]:
      options.translations ?? "app.translations.ts",
    [`virtual:${PACKAGE}/db-schema`]: options.dbSchema ?? "src/db/schema.ts",
  };
  let root = process.cwd();

  return {
    name: PACKAGE,
    enforce: "pre",
    config: () => ({
      // The package imports the virtual modules above, which only this plugin
      // can resolve. Pre-bundling it (in the browser) or leaving it for Node
      // to load (on the server) would both bypass the plugin.
      optimizeDeps: { exclude: [PACKAGE] },
      ssr: { noExternal: [PACKAGE] },
    }),
    configResolved(config) {
      root = config.root;
    },
    resolveId(id) {
      if (!Object.hasOwn(files, id)) return null;
      return this.resolve(path.resolve(root, files[id]));
    },
  };
}
