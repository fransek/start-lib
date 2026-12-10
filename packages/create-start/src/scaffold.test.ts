import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { PackageManager } from "./package-manager";
import { isEmptyDir, scaffold } from "./scaffold";

const templateDir = fileURLToPath(new URL("../template", import.meta.url));

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "create-start-"));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("scaffold", () => {
  async function scaffoldApp(packageManager: PackageManager = "pnpm") {
    const targetDir = path.join(dir, "my-app");
    await scaffold({
      templateDir,
      targetDir,
      packageName: "my-app",
      displayName: "My app",
      startVersion: "^1.2.3",
      packageManager,
    });
    const read = (file: string) => readFile(path.join(targetDir, file), "utf8");
    return { targetDir, read };
  }

  it("names the package and pins @fransek/start", async () => {
    const { read } = await scaffoldApp();
    const pkg = JSON.parse(await read("package.json"));
    expect(pkg.name).toBe("my-app");
    expect(pkg.dependencies["@fransek/start"]).toBe("^1.2.3");
    expect(JSON.stringify(pkg)).not.toContain("workspace:");
  });

  it("uses the display name in the config", async () => {
    const { read } = await scaffoldApp();
    const config = await read("app.config.ts");
    expect(config).toContain('name: { en: "My app" }');
    expect(config).not.toContain("Start app");
  });

  it("restores .gitignore", async () => {
    const { read } = await scaffoldApp();
    await expect(read(".gitignore")).resolves.toContain("node_modules");
    await expect(read("_gitignore")).rejects.toThrow();
  });

  it("includes .env.example, which the next steps tell users to copy", async () => {
    const { read } = await scaffoldApp();
    await expect(read(".env.example")).resolves.toContain("DATABASE_URL=");
  });

  it("approves dependency builds for pnpm", async () => {
    const { read } = await scaffoldApp("pnpm");
    await expect(read("pnpm-workspace.yaml")).resolves.toContain(
      "esbuild: true",
    );
    await expect(read("_pnpm-workspace.yaml")).rejects.toThrow();
  });

  it("leaves pnpm's workspace file out for other package managers", async () => {
    const { read } = await scaffoldApp("npm");
    await expect(read("pnpm-workspace.yaml")).rejects.toThrow();
    await expect(read("_pnpm-workspace.yaml")).rejects.toThrow();
  });

  it("writes the package manager's commands into the README", async () => {
    const { read } = await scaffoldApp();
    const readme = await read("README.md");
    expect(readme).toContain("pnpm dev");
    expect(readme).not.toContain("npm run");
  });

  it("leaves out installed and built files", async () => {
    const { targetDir } = await scaffoldApp();
    expect(await isEmptyDir(path.join(targetDir, "node_modules"))).toBe(true);
    expect(await isEmptyDir(path.join(targetDir, ".tanstack"))).toBe(true);
  });
});

describe("isEmptyDir", () => {
  it("is true for a missing directory", async () => {
    expect(await isEmptyDir(path.join(dir, "missing"))).toBe(true);
  });

  it("ignores .git", async () => {
    await mkdir(path.join(dir, ".git"));
    expect(await isEmptyDir(dir)).toBe(true);
  });

  it("is false with files in it", async () => {
    await writeFile(path.join(dir, "file"), "");
    expect(await isEmptyDir(dir)).toBe(false);
  });
});
