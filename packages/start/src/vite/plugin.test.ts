import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as neon from "./neon";
import { createClaimableDatabase } from "./neon";
import type { StartPluginOptions } from "./plugin";
import { start } from "./plugin";

vi.mock("./neon", async (importOriginal) => ({
  ...(await importOriginal<typeof neon>()),
  createClaimableDatabase: vi.fn(),
}));

let root: string;

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), "start-plugin-"));
  vi.stubEnv("POSTHOG_KEY", undefined);
  vi.stubEnv("VITE_POSTHOG_KEY", undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(root, { recursive: true, force: true });
});

type Hook = (this: unknown, ...args: unknown[]) => unknown;

/** The plugin as Vite drives it, with `this.resolve` answering every file. */
function setup(options?: StartPluginOptions) {
  const plugin = start(options);
  const config = (plugin.config as Hook)(
    { root },
    { mode: "production", command: "build" },
  ) as { optimizeDeps: { include: string[] } };
  (plugin.configResolved as Hook)({ root, envDir: root, mode: "production" });
  const context = { resolve: async (id: string) => ({ id }) };
  const resolve = async (id: string) =>
    (await (plugin.resolveId as Hook).call(context, id)) as
      string | { id: string } | null;
  const load = async (id: string) => {
    const resolved = await resolve(id);
    if (typeof resolved !== "string") return undefined;
    return (plugin.load as Hook).call(context, resolved) as string;
  };
  return {
    resolve,
    load,
    prebundled: config.optimizeDeps.include,
    api: plugin.api!,
  };
}

describe("start", () => {
  it("leaves auth and analytics out by default", async () => {
    const { load } = setup();

    const features = await load("virtual:@fransek/start/features");
    const server = await load("virtual:@fransek/start/server-features");

    expect(features).not.toContain("@fransek/start/analytics");
    expect(features).not.toContain("@fransek/start/auth");
    expect(server).not.toContain("@fransek/start/analytics");
    expect(server).not.toContain("@fransek/start/auth");
    expect(await load("virtual:@fransek/start/enabled-features")).toBe(
      "export const auth = false;\nexport const analytics = false;",
    );
  });

  it("serves the real features once turned on", async () => {
    writeFileSync(path.join(root, "schema.ts"), "export {};");
    const { load } = setup({
      auth: true,
      analytics: true,
      dbSchema: "schema.ts",
    });

    const features = await load("virtual:@fransek/start/features");
    const server = await load("virtual:@fransek/start/server-features");

    expect(features).toContain('from "@fransek/start/analytics/utils"');
    expect(features).toContain('from "@fransek/start/auth/client"');
    expect(server).toContain('from "@fransek/start/analytics/cookie"');
    expect(server).toContain('from "@fransek/start/auth/session"');
  });

  it("turns analytics on when a PostHog key is set at build", async () => {
    vi.stubEnv("POSTHOG_KEY", "phc_test");
    const { load } = setup();

    expect(await load("virtual:@fransek/start/features")).toContain(
      'from "@fransek/start/analytics/utils"',
    );
    expect(await load("virtual:@fransek/start/enabled-features")).toContain(
      "export const analytics = true;",
    );
  });

  it("reads the key from the app's .env files too", async () => {
    writeFileSync(
      path.join(root, ".env.production"),
      "VITE_POSTHOG_KEY=phc_test",
    );
    const { load } = setup();

    expect(await load("virtual:@fransek/start/enabled-features")).toContain(
      "export const analytics = true;",
    );
  });

  it("tells other tools which features are on", () => {
    vi.stubEnv("POSTHOG_KEY", "phc_test");
    writeFileSync(path.join(root, "schema.ts"), "export {};");

    expect(setup({ auth: true, dbSchema: "schema.ts" }).api.features()).toEqual(
      { auth: true, analytics: true },
    );
  });

  it("lets the option win over the key", async () => {
    vi.stubEnv("POSTHOG_KEY", "phc_test");
    const { load } = setup({ analytics: false });

    expect(await load("virtual:@fransek/start/enabled-features")).toContain(
      "export const analytics = false;",
    );
  });

  it("pre-bundles what the package's browser code imports", () => {
    expect(setup().prebundled).toContain("@fransek/start > @fransek/ui/button");
    expect(setup().prebundled).not.toContain(
      "@fransek/start > better-auth/react",
    );
    expect(setup().prebundled).not.toContain("@fransek/start > posthog-js");
  });

  it("pre-bundles a feature's browser dependencies once it is on", () => {
    vi.stubEnv("POSTHOG_KEY", "phc_test");
    writeFileSync(path.join(root, "schema.ts"), "export {};");
    const { prebundled } = setup({ auth: true, dbSchema: "schema.ts" });

    expect(prebundled).toContain("@fransek/start > better-auth/react");
    expect(prebundled).toContain("@fransek/start > posthog-js");
  });

  it("pre-bundles the form components' dependencies once `@fransek/form` is installed", () => {
    expect(setup().prebundled).not.toContain("@fransek/start > @fransek/form");

    mkdirSync(path.join(root, "node_modules/@fransek/form"), {
      recursive: true,
    });

    const { prebundled } = setup();
    expect(prebundled).toContain("@fransek/start > @fransek/form");
    expect(prebundled).toContain("@fransek/start > @fransek/ui/input");
  });

  it("refuses auth without a schema", () => {
    expect(() => setup({ auth: true })).toThrow(
      /no schema at src\/db\/schema\.ts/,
    );
  });

  it("falls back to the package's strings and an empty schema", async () => {
    const { load } = setup();

    expect(await load("virtual:@fransek/start/translations")).toContain(
      "@fransek/start/app/default-translations",
    );
    expect(await load("virtual:@fransek/start/db-schema")).toBe("export {};");
  });

  it("resolves the application's own files where they exist", async () => {
    writeFileSync(path.join(root, "start.translations.ts"), "");
    const { resolve } = setup();

    expect(await resolve("virtual:@fransek/start/translations")).toEqual({
      id: path.join(root, "start.translations.ts"),
    });
    expect(await resolve("virtual:@fransek/start/config")).toEqual({
      id: path.join(root, "start.config.ts"),
    });
  });

  it("no longer reads the app.* names used up to 0.2.0", async () => {
    writeFileSync(path.join(root, "app.config.ts"), "");
    writeFileSync(path.join(root, "app.translations.ts"), "");
    const { resolve, load } = setup();

    expect(await resolve("virtual:@fransek/start/config")).toEqual({
      id: path.join(root, "start.config.ts"),
    });
    expect(await load("virtual:@fransek/start/translations")).toContain(
      "defaultTranslations",
    );
  });

  it("does not fall back for a file named explicitly", async () => {
    const { resolve } = setup({ translations: "strings.ts" });

    expect(await resolve("virtual:@fransek/start/translations")).toEqual({
      id: path.join(root, "strings.ts"),
    });
  });

  it("replaces no components without src/start.components.tsx", async () => {
    const { load } = setup();

    expect(await load("virtual:@fransek/start/components")).toBe(
      "export default {};",
    );
  });

  it("resolves the application's components file where it exists", async () => {
    mkdirSync(path.join(root, "src"));
    writeFileSync(path.join(root, "src/start.components.tsx"), "");
    const { resolve } = setup();

    expect(await resolve("virtual:@fransek/start/components")).toEqual({
      id: path.join(root, "src/start.components.tsx"),
    });
  });

  it("builds the package's own auth without src/start.auth.ts", async () => {
    const { load } = setup();

    expect(await load("virtual:@fransek/start/auth")).toContain(
      "export const auth = createAuth();",
    );
    expect(await load("virtual:@fransek/start/auth-client")).toContain(
      "export const authClient = createAuthClient();",
    );
  });

  it("resolves the application's auth files where they exist", async () => {
    mkdirSync(path.join(root, "src"));
    writeFileSync(path.join(root, "src/start.auth.ts"), "");
    writeFileSync(path.join(root, "src/start.auth-client.ts"), "");
    const { resolve } = setup();

    expect(await resolve("virtual:@fransek/start/auth")).toEqual({
      id: path.join(root, "src/start.auth.ts"),
    });
    expect(await resolve("virtual:@fransek/start/auth-client")).toEqual({
      id: path.join(root, "src/start.auth-client.ts"),
    });
  });

  it("ignores every other module", async () => {
    const { resolve } = setup();

    expect(await resolve("react")).toBeNull();
  });
});

describe("start's claimable database", () => {
  const created = {
    url: "postgresql://u:p@ep-1-pooler.aws.neon.tech/neondb",
    claimUrl: "https://neon.new/database/abc",
    expiresAt: new Date("2026-12-14T12:00:00Z"),
  };

  beforeEach(() => {
    vi.stubEnv("CI", "");
    vi.stubEnv("DATABASE_URL", undefined);
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.mocked(createClaimableDatabase).mockResolvedValue(created);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.mocked(createClaimableDatabase).mockReset();
  });

  type ConfigHook = (
    config: { root?: string; envDir?: string },
    env: { command: "serve" | "build"; mode: string },
  ) => Promise<unknown>;

  const serve = (
    options: StartPluginOptions = {},
    env: { command: "serve" | "build"; mode: string } = {
      command: "serve",
      mode: "development",
    },
  ) => (start(options).config as ConfigHook)({ root }, env);

  it("creates one in development when the app has a schema", async () => {
    mkdirSync(path.join(root, "src/db"), { recursive: true });
    writeFileSync(path.join(root, "src/db/schema.ts"), "export {};");

    await serve();

    expect(createClaimableDatabase).toHaveBeenCalledOnce();
    expect(readFileSync(path.join(root, ".env.local"), "utf8")).toContain(
      `DATABASE_URL=${created.url}`,
    );
    expect(process.env.DATABASE_URL).toBe(created.url);
  });

  it("creates one when auth is on", async () => {
    await serve({ auth: true });

    expect(createClaimableDatabase).toHaveBeenCalledOnce();
  });

  it("creates none for an app without a database", async () => {
    await serve();

    expect(createClaimableDatabase).not.toHaveBeenCalled();
  });

  it("creates none when DATABASE_URL is set in a .env file", async () => {
    writeFileSync(path.join(root, ".env"), "DATABASE_URL=postgres://x/y");

    await serve({ auth: true });

    expect(createClaimableDatabase).not.toHaveBeenCalled();
  });

  it("treats a blank DATABASE_URL as unset", async () => {
    writeFileSync(path.join(root, ".env.local"), "DATABASE_URL=\n");

    await serve({ auth: true });

    expect(createClaimableDatabase).toHaveBeenCalledOnce();
  });

  it("creates none in a build, a test run, CI or when turned off", async () => {
    await serve({ auth: true }, { command: "build", mode: "production" });
    await serve({ auth: true }, { command: "serve", mode: "test" });
    await serve({ auth: true, claimableDatabase: false });
    vi.stubEnv("CI", "true");
    await serve({ auth: true });

    expect(createClaimableDatabase).not.toHaveBeenCalled();
  });

  it("still starts when creating one fails", async () => {
    vi.mocked(createClaimableDatabase).mockRejectedValue(new Error("offline"));

    await expect(serve({ auth: true })).resolves.toBeDefined();
    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("offline"),
    );
  });
});
