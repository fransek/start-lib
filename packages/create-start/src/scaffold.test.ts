import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { PackageManager } from "./package-manager";
import { isEmptyDir, scaffold } from "./scaffold";
import { templates } from "./templates";

const templatesDir = fileURLToPath(new URL("../templates", import.meta.url));

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "create-start-"));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

async function scaffoldApp(
  packageManager: PackageManager = "pnpm",
  template = "minimal",
) {
  const targetDir = path.join(dir, "my-app");
  await scaffold({
    templateDir: path.join(templatesDir, template),
    targetDir,
    packageName: "my-app",
    displayName: "My app",
    startVersion: "^1.2.3",
    packageManager,
  });
  const read = (file: string) => readFile(path.join(targetDir, file), "utf8");
  return { targetDir, read };
}

it("has a directory for every template, and no other", async () => {
  const dirs = await readdir(templatesDir);
  expect(dirs.sort()).toEqual(templates.map((t) => t.name).sort());
});

describe.each(templates.map((t) => t.name))("every template: %s", (name) => {
  it("names the package and pins @fransek/start", async () => {
    const { read } = await scaffoldApp("pnpm", name);
    const pkg = JSON.parse(await read("package.json"));
    expect(pkg.name).toBe("my-app");
    expect(pkg.dependencies["@fransek/start"]).toBe("^1.2.3");
    expect(JSON.stringify(pkg)).not.toContain("workspace:");
  });

  it("replaces the template's name everywhere", async () => {
    const { targetDir, read } = await scaffoldApp("pnpm", name);
    const entries = await readdir(targetDir, {
      recursive: true,
      withFileTypes: true,
    });
    for (const entry of entries.filter((e) => e.isFile())) {
      const file = path.relative(
        targetDir,
        path.join(entry.parentPath, entry.name),
      );
      expect(await read(file), file).not.toContain("Start app");
    }
  });

  it("restores .gitignore and ships .env.example", async () => {
    const { read } = await scaffoldApp("pnpm", name);
    await expect(read(".gitignore")).resolves.toContain("node_modules");
    await expect(read("_gitignore")).rejects.toThrow();
    await expect(read(".env.example")).resolves.toContain("DATABASE_URL=");
  });

  it("ships the tooling and a CI setup for the package manager", async () => {
    const { read } = await scaffoldApp("npm", name);
    const pkg = JSON.parse(await read("package.json"));
    expect(pkg.scripts).toMatchObject({
      lint: "eslint",
      test: "vitest run",
      prepare: "husky",
    });
    await expect(read(".husky/pre-commit")).resolves.toContain("lint-staged");
    await expect(read(".github/actions/setup/action.yml")).resolves.toContain(
      "npm ci",
    );
    const ci = await read(".github/workflows/ci.yml");
    expect(ci).toContain("run: npm run lint");
    expect(ci).not.toContain("pnpm");
    await expect(read("CLAUDE.md")).resolves.toContain("npm run lint");
  });
});

it("sets up Husky on postinstall for Yarn, which runs no prepare", async () => {
  const { read } = await scaffoldApp("yarn");
  const pkg = JSON.parse(await read("package.json"));
  expect(pkg.scripts.prepare).toBeUndefined();
  expect(pkg.scripts.postinstall).toBe("husky");
});

it("rewrites the docs' commands for the package manager", async () => {
  const { read } = await scaffoldApp("pnpm");
  const claude = await read("CLAUDE.md");
  expect(claude).toContain("pnpm lint");
  expect(claude).not.toContain("npm run");
});

describe("the full template", () => {
  it("has the database set up", async () => {
    const { read } = await scaffoldApp("npm", "full");
    await expect(read("drizzle.config.ts")).resolves.toContain(
      "./src/db/schema.ts",
    );
    const readme = await read("README.md");
    expect(readme).toContain("npm run db:migrate");
  });
});

describe("scaffold", () => {
  it("uses the display name in the config", async () => {
    const { read } = await scaffoldApp();
    const config = await read("app.config.ts");
    expect(config).toContain('name: "My app"');
    expect(config).not.toContain("Start app");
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
