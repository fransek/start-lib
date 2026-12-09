import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { StartPluginOptions } from "./plugin";
import { start } from "./plugin";

let root: string;

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), "start-plugin-"));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

type Hook = (this: unknown, ...args: unknown[]) => unknown;

/** The plugin as Vite drives it, with `this.resolve` answering every file. */
function setup(options?: StartPluginOptions) {
  const plugin = start(options);
  (plugin.configResolved as Hook)({ root });
  const context = { resolve: async (id: string) => ({ id }) };
  const resolve = async (id: string) =>
    (await (plugin.resolveId as Hook).call(context, id)) as
      | string
      | { id: string }
      | null;
  const load = async (id: string) => {
    const resolved = await resolve(id);
    if (typeof resolved !== "string") return undefined;
    return (plugin.load as Hook).call(context, resolved) as string;
  };
  return { resolve, load };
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
    writeFileSync(path.join(root, "app.translations.ts"), "");
    const { resolve } = setup();

    expect(await resolve("virtual:@fransek/start/translations")).toEqual({
      id: path.join(root, "app.translations.ts"),
    });
    expect(await resolve("virtual:@fransek/start/config")).toEqual({
      id: path.join(root, "app.config.ts"),
    });
  });

  it("does not fall back for a file named explicitly", async () => {
    const { resolve } = setup({ translations: "strings.ts" });

    expect(await resolve("virtual:@fransek/start/translations")).toEqual({
      id: path.join(root, "strings.ts"),
    });
  });

  it("ignores every other module", async () => {
    const { resolve } = setup();

    expect(await resolve("react")).toBeNull();
  });
});
