import {
  cp,
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { rewriteCommands, SETUP_ACTION, setupAction } from "./ci";
import type { PackageManager } from "./package-manager";
import { runScript } from "./package-manager";

export interface ScaffoldOptions {
  /** The template to copy: a directory in `templates/` in this package. */
  templateDir: string;
  targetDir: string;
  packageName: string;
  displayName: string;
  /** The `@fransek/start` version range the app depends on, such as `^0.1.0`. */
  startVersion: string;
  packageManager: PackageManager;
  /** The package manager's major version, where known, for CI to install. */
  packageManagerVersion?: string;
}

/** What the template calls itself, replaced with the project's display name. */
const TEMPLATE_DISPLAY_NAME = "Start app";

// Each template is a workspace member, so it is built and type-checked with the
// package; its install and build output must not travel with it.
const SKIPPED = new Set([
  "node_modules",
  "dist",
  ".output",
  ".tanstack",
  ".nitro",
  ".env",
  ".env.local",
  "test-results",
  "playwright-report",
]);

// Husky's generated hook runners, which `prepare` writes on install.
const HUSKY_RUNNERS = path.join(".husky", "_");

const WORKFLOWS = path.join(".github", "workflows");

// Files whose `npm run <script>` commands are rewritten for the app's
// package manager.
const DOCS = new Set(["README.md", "CLAUDE.md"]);

// npm drops `.gitignore` from a published package, so the template keeps it
// under another name.
const RENAMED: Record<string, string> = { _gitignore: ".gitignore" };

// pnpm's build approvals. Under its real name it would make the template its
// own workspace root inside this repo, so it is renamed only in a pnpm app and
// left out of the others.
const PNPM_WORKSPACE = "_pnpm-workspace.yaml";

const TEXT_FILE = /\.(?:ts|tsx|json|md|example)$/;

/** Whether `dir` is missing or empty, apart from a `.git` directory. */
export async function isEmptyDir(dir: string): Promise<boolean> {
  try {
    const entries = await readdir(dir);
    return entries.every((entry) => entry === ".git");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return true;
    throw error;
  }
}

/** Copies the template into `targetDir` and makes it the project's own. */
export async function scaffold(options: ScaffoldOptions): Promise<void> {
  const { templateDir, targetDir } = options;
  await mkdir(targetDir, { recursive: true });
  await cp(templateDir, targetDir, {
    recursive: true,
    filter: (source) =>
      !SKIPPED.has(path.basename(source)) && !source.endsWith(HUSKY_RUNNERS),
  });

  for (const [from, to] of Object.entries(RENAMED)) {
    const source = path.join(targetDir, from);
    if (await exists(source)) await rename(source, path.join(targetDir, to));
  }

  const pnpmWorkspace = path.join(targetDir, PNPM_WORKSPACE);
  if (await exists(pnpmWorkspace)) {
    if (options.packageManager === "pnpm") {
      await rename(pnpmWorkspace, path.join(targetDir, "pnpm-workspace.yaml"));
    } else {
      await rm(pnpmWorkspace);
    }
  }

  const workflows = path.join(targetDir, WORKFLOWS);
  if (await exists(workflows)) {
    await writeCi(targetDir, options);
  }

  for (const file of await listFiles(targetDir)) {
    if (!TEXT_FILE.test(file)) continue;
    const original = await readFile(file, "utf8");
    const updated = rewrite(original, path.relative(targetDir, file), options);
    if (updated !== original) await writeFile(file, updated);
  }
}

function rewrite(
  content: string,
  relativePath: string,
  options: ScaffoldOptions,
): string {
  if (relativePath === "package.json") {
    const pkg = JSON.parse(content) as {
      name: string;
      scripts: Record<string, string>;
      dependencies: Record<string, string>;
    };
    pkg.name = options.packageName;
    pkg.dependencies["@fransek/start"] = options.startVersion;
    // Yarn 2+ runs no `prepare` on install, so Husky would never set up the
    // hooks; both Yarn lines run `postinstall`.
    if (options.packageManager === "yarn" && pkg.scripts.prepare) {
      const { prepare, ...scripts } = pkg.scripts;
      pkg.scripts = { ...scripts, postinstall: prepare };
    }
    return `${JSON.stringify(pkg, null, 2)}\n`;
  }

  let result = content.replaceAll(TEMPLATE_DISPLAY_NAME, options.displayName);
  if (DOCS.has(relativePath)) {
    result = result.replace(/npm run (\S+)/g, (_, script: string) =>
      runScript(options.packageManager, script),
    );
  }
  return result;
}

/**
 * Writes the setup action the workflows start from, and fits the workflows'
 * commands to the app's package manager.
 */
async function writeCi(
  targetDir: string,
  options: ScaffoldOptions,
): Promise<void> {
  const { packageManager, packageManagerVersion } = options;
  const action = path.join(targetDir, SETUP_ACTION);
  await mkdir(path.dirname(action), { recursive: true });
  await writeFile(action, setupAction(packageManager, packageManagerVersion));

  const workflows = path.join(targetDir, WORKFLOWS);
  for (const name of await readdir(workflows)) {
    const file = path.join(workflows, name);
    const original = await readFile(file, "utf8");
    const updated = rewriteCommands(original, packageManager);
    if (updated !== original) await writeFile(file, updated);
  }
}

async function listFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name));
}

async function exists(file: string): Promise<boolean> {
  return stat(file).then(
    () => true,
    () => false,
  );
}
