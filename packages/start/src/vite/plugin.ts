import { existsSync } from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";
import { loadEnv } from "vite";

export interface StartPluginOptions {
  /** The application's config, built with `defineConfig`. Default: `app.config.ts`. */
  config?: string;
  /**
   * The application's `translations` for the package's own strings. Default:
   * `app.translations.ts`, or the package's English strings when that file
   * does not exist.
   */
  translations?: string;
  /**
   * The application's Drizzle schema module. Default: `src/db/schema.ts`, or
   * an empty schema when that file does not exist.
   */
  dbSchema?: string;
  /**
   * Better Auth: the session behind every request (`getUser`), the auth
   * client and the `/api/auth` endpoints. Needs a database, with the Better
   * Auth tables in its schema, and `better-auth`, `drizzle-orm` and `pg`
   * installed. Default: off, so every request is a signed-out visitor's.
   */
  auth?: boolean;
  /**
   * PostHog: `AppError` reports itself, and the API's middleware records each
   * request. Needs `posthog-js`, `posthog-node` and `@posthog/react`
   * installed. Default: on when `POSTHOG_KEY` or `VITE_POSTHOG_KEY` is set
   * where the app is built (the shell or a `.env` file), off otherwise.
   */
  analytics?: boolean;
  /**
   * The package's own React components to replace with the application's,
   * each a file whose default export takes the same props: `LoadingProps`,
   * `AppErrorComponentProps`, `ErrorReferenceProps` or `LinkEmailProps`.
   * Everything in the package that renders one renders the replacement, and
   * the package's own (`DefaultLoading` and so on) is left out of the bundle,
   * there to wrap if the replacement wants to. A file must not import the
   * component it replaces, only its `Default*`. Default: the package's own.
   */
  components?: Partial<Record<SwappableComponent, string>>;
}

/** The package's built-in components, each with the file and export of its default. */
const SWAPPABLE_COMPONENTS = {
  Loading: ["module/default-loading", "DefaultLoading"],
  AppErrorComponent: [
    "module/default-app-error-component",
    "DefaultAppErrorComponent",
  ],
  ErrorReference: ["module/default-error-reference", "DefaultErrorReference"],
  LinkEmail: ["email/default-link-email", "DefaultLinkEmail"],
} as const;

export type SwappableComponent = keyof typeof SWAPPABLE_COMPONENTS;

const PACKAGE = "@fransek/start";
const virtual = (name: string) => `virtual:${PACKAGE}/${name}`;
// Rollup's convention for a module no file backs, so no other plugin tries to
// load it from disk.
const loaded = (id: string) => `\0${id}`;

/**
 * Connects the package to the application: its config, translations,
 * database schema and any components it swaps for the package's own, each read
 * by the package through a virtual module that this resolves, and the optional
 * features it turned on. A feature left off
 * is replaced by a stand-in that imports nothing, so its dependencies need
 * not be installed and never reach a bundle. Paths are relative to the Vite
 * root.
 *
 * Add it before `tanstackStart()`. The files' types are registered
 * separately, through `Register` in `@fransek/start/app/register`.
 */
export function start(options: StartPluginOptions = {}): Plugin {
  const auth = options.auth ?? false;
  // Settled in `configResolved`, once the environment can be read.
  let analytics = options.analytics ?? false;
  let root = process.cwd();

  // Each optional file, with the module that stands in when it is missing.
  // One the application names explicitly must exist.
  const files: Record<string, { file: string; fallback?: string }> = {
    [virtual("config")]: { file: options.config ?? "app.config.ts" },
    [virtual("translations")]: {
      file: options.translations ?? "app.translations.ts",
      fallback: options.translations
        ? undefined
        : `export { defaultTranslations as translations } from "${PACKAGE}/app/default-translations";`,
    },
    [virtual("db-schema")]: {
      file: options.dbSchema ?? "src/db/schema.ts",
      fallback: options.dbSchema ? undefined : "export {};",
    },
  };
  for (const [name, file] of Object.entries(options.components ?? {})) {
    if (!Object.hasOwn(SWAPPABLE_COMPONENTS, name)) {
      throw new Error(
        `${PACKAGE}: there is no component ${name} to swap. The swappable ones are ${Object.keys(SWAPPABLE_COMPONENTS).join(", ")}.`,
      );
    }
    if (file) files[virtual(`components/${name}`)] = { file };
  }

  const generate = (): Record<string, string> => ({
    [virtual("features")]: [
      analytics
        ? `export { captureAppError, resetIdentity } from "${PACKAGE}/analytics/utils";`
        : "export function captureAppError() {}\nexport function resetIdentity() {}",
      auth
        ? `export { getClientUser } from "${PACKAGE}/auth/client";`
        : "export async function getClientUser() { return null; }",
    ].join("\n"),
    [virtual("server-features")]: [
      analytics
        ? `export { distinctIdFromRequest } from "${PACKAGE}/analytics/cookie";`
        : "export function distinctIdFromRequest() { return undefined; }",
      auth
        ? `export { userFromRequest } from "${PACKAGE}/auth/session";`
        : `import { Result } from "evercatch";\nexport async function userFromRequest() { return Result.ok(null); }`,
    ].join("\n"),
    [virtual("enabled-features")]:
      `export const auth = ${auth};\nexport const analytics = ${analytics};`,
    // Each component the application did not swap: the package's own. One per
    // module, so a component's dependencies (react-email's, say) load only
    // where it is rendered, and need not be installed where it never is.
    ...Object.fromEntries(
      Object.entries(SWAPPABLE_COMPONENTS)
        .filter(
          ([name]) => !Object.hasOwn(files, virtual(`components/${name}`)),
        )
        .map(([name, [file, exported]]) => [
          virtual(`components/${name}`),
          `export { ${exported} as default } from "${PACKAGE}/${file}";`,
        ]),
    ),
  });
  let generated = generate();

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
      // Read when the app is built, not when it runs: leaving PostHog out of
      // the bundle is only possible then. The key is fixed at build time
      // anyway, since Vite inlines `VITE_POSTHOG_KEY` into the client.
      if (options.analytics === undefined) {
        // The shell's variables and the app's `.env` files, as Vite reads
        // them; a blank one counts as unset, as in the package's own env.
        const env = loadEnv(config.mode, config.envDir || root, "");
        analytics = Boolean(env.POSTHOG_KEY || env.VITE_POSTHOG_KEY);
        generated = generate();
      }
      for (const name of Object.keys(SWAPPABLE_COMPONENTS)) {
        const id = virtual(`components/${name}`);
        if (!Object.hasOwn(files, id)) continue;
        const { file } = files[id];
        if (!existsSync(path.resolve(root, file))) {
          throw new Error(
            `${PACKAGE}: components.${name} is ${file}, which does not exist.`,
          );
        }
      }
      const schema = files[virtual("db-schema")].file;
      if (auth && !existsSync(path.resolve(root, schema))) {
        throw new Error(
          `${PACKAGE}: auth stores its users in the database, but there is no schema at ${schema}. Add one with the Better Auth tables, or turn auth off.`,
        );
      }
    },
    resolveId(id) {
      if (Object.hasOwn(generated, id)) return loaded(id);
      if (!Object.hasOwn(files, id)) return null;
      const { file, fallback } = files[id];
      const absolute = path.resolve(root, file);
      if (fallback !== undefined && !existsSync(absolute)) return loaded(id);
      return this.resolve(absolute);
    },
    load(id) {
      if (!id.startsWith("\0")) return null;
      const name = id.slice(1);
      if (Object.hasOwn(generated, name)) return generated[name];
      if (Object.hasOwn(files, name)) return files[name].fallback ?? null;
      return null;
    },
  };
}
