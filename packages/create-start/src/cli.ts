import { spawn } from "node:child_process";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs, styleText } from "node:util";
import { toDisplayName, toPackageName, validatePackageName } from "./names";
import {
  detectMajorVersion,
  detectPackageManager,
  isPackageManager,
  packageManagers,
  runScript,
} from "./package-manager";
import { isEmptyDir, scaffold } from "./scaffold";
import type { Template } from "./templates";
import { findTemplate, templates } from "./templates";

export interface CliContext {
  argv: string[];
  cwd: string;
  /** `templates/` in this package, holding a directory per template. */
  templatesDir: string;
  /** This CLI's version, which is also the `@fransek/start` version it scaffolds. */
  version: string;
  interactive: boolean;
}

const DEFAULT_DIRECTORY = "my-start-app";

const HELP = `Create an app on @fransek/start.

Usage:
  pnpm create @fransek/start [directory] [options]
  npm create @fransek/start@latest [directory] -- [options]

Options:
  -t, --template <name>   The app to start from (default: ${templates[0].name})
  --package-manager <pm>  pnpm, npm, yarn or bun (default: the one running this)
  --no-install            Skip installing dependencies
  --no-git                Skip creating a git repository
  -f, --force             Write into a directory that is not empty
  -y, --yes               Accept the defaults instead of asking
  -v, --version           Print the version
  -h, --help              Print this help

Templates:
${templates.map((t) => `  ${t.name.padEnd(9)}${t.description}`).join("\n")}
`;

class CliError extends Error {}

/** Runs the CLI and returns its exit code. */
export async function run(context: CliContext): Promise<number> {
  try {
    await main(context);
    return 0;
  } catch (error) {
    if (error instanceof CliError) {
      console.error(styleText("red", `✖ ${error.message}`));
      return 1;
    }
    throw error;
  }
}

async function main(context: CliContext): Promise<void> {
  const { values, positionals } = parseCliArgs(context.argv);

  if (values.help) {
    console.log(HELP);
    return;
  }
  if (values.version) {
    console.log(context.version);
    return;
  }

  const pmOption = values["package-manager"];
  if (pmOption !== undefined && !isPackageManager(pmOption)) {
    throw new CliError(
      `Unknown package manager "${pmOption}"; use one of ${packageManagers.join(", ")}.`,
    );
  }
  const packageManager =
    pmOption ?? detectPackageManager(process.env.npm_config_user_agent);
  const ask = context.interactive && !values.yes;

  const templateOption = values.template;
  if (templateOption !== undefined && !findTemplate(templateOption)) {
    throw new CliError(
      `Unknown template "${templateOption}"; use one of ${templates.map((t) => t.name).join(", ")}.`,
    );
  }

  const directory =
    positionals[0] ??
    (ask
      ? await prompt("Project directory", DEFAULT_DIRECTORY)
      : DEFAULT_DIRECTORY);
  const targetDir = path.resolve(context.cwd, directory);
  const packageName = toPackageName(targetDir);
  const invalid = validatePackageName(packageName);
  if (invalid) {
    throw new CliError(
      `"${packageName}" is not a valid package name: it ${invalid}.`,
    );
  }

  if (!values.force && !(await isEmptyDir(targetDir))) {
    const overwrite =
      ask &&
      (await confirm(
        `${path.relative(context.cwd, targetDir) || "."} is not empty. Write into it anyway?`,
        false,
      ));
    if (!overwrite) {
      throw new CliError(
        `${targetDir} is not empty. Choose another directory, or pass --force.`,
      );
    }
  }

  const template =
    (templateOption && findTemplate(templateOption)) ||
    (ask ? await pickTemplate() : templates[0]);

  await scaffold({
    templateDir: path.join(context.templatesDir, template.name),
    targetDir,
    packageName,
    displayName: toDisplayName(packageName),
    startVersion: `^${context.version}`,
    packageManager,
    packageManagerVersion: detectMajorVersion(
      process.env.npm_config_user_agent,
      packageManager,
    ),
  });
  console.log(
    `${styleText("green", "✔")} Created ${packageName} in ${targetDir}`,
  );

  // Before installing: the install runs Husky, which sets up the commit hooks
  // only in a repository that already exists.
  const repository = values.git && (await initGit(targetDir));

  let installed = false;
  if (values.install) {
    console.log(`Installing dependencies with ${packageManager}...`);
    installed = (await exec(packageManager, ["install"], targetDir)) === 0;
    if (!installed) {
      console.warn(
        styleText(
          "yellow",
          `⚠ ${packageManager} install failed; run it yourself.`,
        ),
      );
    }
  }

  if (repository && (await commitAll(targetDir))) {
    console.log(`${styleText("green", "✔")} Created a git repository`);
  }

  const relative = path.relative(context.cwd, targetDir);
  const steps = [
    ...(relative
      ? [`cd ${relative.includes(" ") ? `"${relative}"` : relative}`]
      : []),
    ...(installed ? [] : [`${packageManager} install`]),
    ...template.setup(packageManager),
    runScript(packageManager, "dev"),
  ];
  console.log(
    `\nNext steps:\n${steps.map((step) => `  ${step}`).join("\n")}\n`,
  );
}

function parseCliArgs(argv: string[]) {
  try {
    return parseArgs({
      args: argv,
      allowPositionals: true,
      allowNegative: true,
      options: {
        template: { type: "string", short: "t" },
        "package-manager": { type: "string" },
        install: { type: "boolean", default: true },
        git: { type: "boolean", default: true },
        force: { type: "boolean", short: "f", default: false },
        yes: { type: "boolean", short: "y", default: false },
        version: { type: "boolean", short: "v", default: false },
        help: { type: "boolean", short: "h", default: false },
      },
    });
  } catch (error) {
    throw new CliError(`${(error as Error).message}\n\n${HELP}`);
  }
}

async function prompt(question: string, fallback: string): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await rl.question(
      `${question} ${styleText("dim", `(${fallback})`)} `,
    );
    return answer.trim() || fallback;
  } finally {
    rl.close();
  }
}

async function pickTemplate(): Promise<Template> {
  const list = templates
    .map(
      (t, i) =>
        `  ${i + 1}. ${styleText("bold", t.name)} ${styleText("dim", `— ${t.description}`)}`,
    )
    .join("\n");
  console.log(`Templates:\n${list}`);
  for (;;) {
    const answer = await prompt("Template", templates[0].name);
    const index = Number(answer);
    const picked =
      Number.isInteger(index) && index >= 1
        ? templates.at(index - 1)
        : findTemplate(answer);
    if (picked) return picked;
    console.log(`Enter 1-${templates.length} or a template's name.`);
  }
}

async function confirm(question: string, fallback: boolean): Promise<boolean> {
  const answer = await prompt(question, fallback ? "Y/n" : "y/N");
  if (answer === "Y/n" || answer === "y/N") return fallback;
  return /^y(es)?$/i.test(answer);
}

/** Best effort: an app without git, or a git without an identity, still works. */
async function initGit(cwd: string): Promise<boolean> {
  if (
    (await exec("git", ["rev-parse", "--is-inside-work-tree"], cwd, true)) === 0
  ) {
    // Already inside a repository, such as a monorepo; a nested one would be a mistake.
    return false;
  }
  return (await exec("git", ["init", "--quiet"], cwd, true)) === 0;
}

async function commitAll(cwd: string): Promise<boolean> {
  await exec("git", ["add", "--all"], cwd, true);
  const committed =
    (await exec(
      "git",
      [
        "commit",
        "--quiet",
        "--no-verify",
        "-m",
        "Initial commit from @fransek/create-start",
      ],
      cwd,
      true,
    )) === 0;
  return committed;
}

function exec(
  command: string,
  args: string[],
  cwd: string,
  quiet = false,
): Promise<number> {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd,
      stdio: quiet ? "ignore" : "inherit",
      // Windows runs package managers through their .cmd shims.
      shell: process.platform === "win32",
    });
    child.on("error", () => resolve(1));
    child.on("close", (code) => resolve(code ?? 1));
  });
}
