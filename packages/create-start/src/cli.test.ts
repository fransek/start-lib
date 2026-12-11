import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { run } from "./cli";

const templatesDir = fileURLToPath(new URL("../templates", import.meta.url));

let cwd: string;
let output: string[];
beforeEach(async () => {
  cwd = await mkdtemp(path.join(tmpdir(), "create-start-cli-"));
  output = [];
  const record = (...args: unknown[]) => void output.push(args.join(" "));
  vi.spyOn(console, "log").mockImplementation(record);
  vi.spyOn(console, "error").mockImplementation(record);
});
afterEach(async () => {
  vi.restoreAllMocks();
  await rm(cwd, { recursive: true, force: true });
});

function create(...args: string[]) {
  return run({
    argv: [
      "my-app",
      "--yes",
      "--no-install",
      "--no-git",
      "--package-manager",
      "npm",
      ...args,
    ],
    cwd,
    templatesDir,
    version: "1.2.3",
    interactive: false,
  });
}

const exists = (file: string) =>
  stat(path.join(cwd, "my-app", file)).then(
    () => true,
    () => false,
  );

describe("--template", () => {
  it("defaults to the minimal template", async () => {
    expect(await create()).toBe(0);
    expect(await exists("drizzle.config.ts")).toBe(false);
    expect(output.join("\n")).not.toContain("db:migrate");
  });

  it("scaffolds the full template, with its setup in the next steps", async () => {
    expect(await create("--template", "full")).toBe(0);
    expect(await exists("drizzle.config.ts")).toBe(true);
    const next = output.join("\n");
    expect(next).toContain("cp .env.example .env.local");
    expect(next).toContain("npm run db:migrate");
  });

  it("refuses a template that does not exist", async () => {
    expect(await create("-t", "huge")).toBe(1);
    expect(output.join("\n")).toContain('Unknown template "huge"');
    expect(await exists("package.json")).toBe(false);
  });
});
