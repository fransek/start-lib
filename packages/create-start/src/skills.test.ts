import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, expect, it } from "vitest";
import { scaffold } from "./scaffold";
import { templates } from "./templates";

const templatesDir = fileURLToPath(new URL("../templates", import.meta.url));
const publishedDir = fileURLToPath(new URL("../../../skills", import.meta.url));
const SKILLS = path.join(".claude", "skills");

async function readSkills(root: string): Promise<Record<string, string>> {
  return readSkillsIn(path.join(root, SKILLS));
}

async function readSkillsIn(dir: string): Promise<Record<string, string>> {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true });
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name));
  const skills: Record<string, string> = {};
  for (const file of files.sort()) {
    skills[path.relative(dir, file)] = await readFile(file, "utf8");
  }
  return skills;
}

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "create-start-skills-"));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

// They teach the package, not the template, so one edit has to reach both.
it("gives every template the same agent skills", async () => {
  const [first, ...rest] = await Promise.all(
    templates.map((t) => readSkills(path.join(templatesDir, t.name))),
  );
  expect(Object.keys(first)).not.toHaveLength(0);
  for (const skills of rest) expect(skills).toEqual(first);
});

// `npx skills add fransek/start-lib` installs the repo's top-level skills/, so
// it has to be the same set the templates ship.
it("publishes the templates' agent skills unchanged in skills/", async () => {
  const template = path.join(templatesDir, templates[0].name);
  expect(await readSkillsIn(publishedDir)).toEqual(await readSkills(template));
});

it("names each skill in its frontmatter after its directory", async () => {
  const skills = await readSkills(path.join(templatesDir, templates[0].name));
  for (const [file, content] of Object.entries(skills)) {
    const name = /^---\nname: (\S+)\n/.exec(content)?.[1];
    expect(name, file).toBe(path.dirname(file));
    expect(content, file).toMatch(/\ndescription: /);
  }
});

it("copies the skills into a scaffolded app unchanged", async () => {
  const template = path.join(templatesDir, templates[0].name);
  const targetDir = path.join(dir, "my-app");
  await scaffold({
    templateDir: template,
    targetDir,
    packageName: "my-app",
    displayName: "My app",
    startVersion: "^1.2.3",
    packageManager: "pnpm",
  });
  expect(await readSkills(targetDir)).toEqual(await readSkills(template));
});
