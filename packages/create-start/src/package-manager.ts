export type PackageManager = "pnpm" | "npm" | "yarn" | "bun";

export const packageManagers: readonly PackageManager[] = [
  "pnpm",
  "npm",
  "yarn",
  "bun",
];

export function isPackageManager(value: string): value is PackageManager {
  return (packageManagers as readonly string[]).includes(value);
}

/**
 * The package manager that ran this CLI, from the user agent each of them
 * sets (`pnpm create`, `npm create`, `yarn create`, `bun create`).
 */
export function detectPackageManager(
  userAgent: string | undefined,
): PackageManager {
  const name = userAgent?.split("/")[0];
  return name && isPackageManager(name) ? name : "npm";
}

/** How to run a package script with `pm`, as a user would type it. */
export function runScript(pm: PackageManager, script: string): string {
  return pm === "npm" || pm === "bun"
    ? `${pm} run ${script}`
    : `${pm} ${script}`;
}

/**
 * The major version of `pm`, from the user agent, when `pm` is what ran this
 * CLI.
 */
export function detectMajorVersion(
  userAgent: string | undefined,
  pm: PackageManager,
): string | undefined {
  const match = /^(\w+)\/(\d+)\./.exec(userAgent ?? "");
  return match?.[1] === pm ? match[2] : undefined;
}
