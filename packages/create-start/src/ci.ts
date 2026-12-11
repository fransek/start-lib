import type { PackageManager } from "./package-manager";
import { runScript } from "./package-manager";

/** Where the templates' workflows find their setup steps. */
export const SETUP_ACTION = ".github/actions/setup/action.yml";

/**
 * The composite action every CI job starts with: the package manager, the
 * Node.js version in `.nvmrc` and the locked dependencies. `version` is the
 * package manager's major version, where known, so CI reads the lockfile
 * with the release that wrote it.
 */
export function setupAction(pm: PackageManager, version?: string): string {
  const steps: Record<PackageManager, string> = {
    pnpm: `    - name: Setup pnpm
      uses: pnpm/action-setup@v6
      with:
        version: ${version ?? "latest"}

    - name: Setup Node.js
      uses: actions/setup-node@v7
      with:
        node-version-file: .nvmrc
        cache: pnpm

    - name: Install dependencies
      shell: bash
      run: pnpm install --frozen-lockfile`,
    npm: `    - name: Setup Node.js
      uses: actions/setup-node@v7
      with:
        node-version-file: .nvmrc
        cache: npm

    - name: Install dependencies
      shell: bash
      run: npm ci`,
    // Corepack picks the Yarn release in \`packageManager\`, which Yarn 2+
    // writes on its first install, and Yarn 1 without one.
    yarn: `    - name: Setup Node.js
      uses: actions/setup-node@v7
      with:
        node-version-file: .nvmrc

    - name: Setup Yarn
      shell: bash
      run: corepack enable

    - name: Install dependencies
      shell: bash
      run: yarn install --frozen-lockfile`,
    bun: `    - name: Setup Node.js
      uses: actions/setup-node@v7
      with:
        node-version-file: .nvmrc

    - name: Setup Bun
      uses: oven-sh/setup-bun@v2
      with:
        bun-version: ${version ?? "latest"}

    - name: Install dependencies
      shell: bash
      run: bun install --frozen-lockfile`,
  };

  return `name: Setup
description: ${pm}, the Node.js version in .nvmrc, and the locked dependencies. Run actions/checkout first, since this action lives in the repository.

runs:
  using: composite
  steps:
${steps[pm]}
`;
}

const EXEC: Record<PackageManager, string> = {
  pnpm: "pnpm exec",
  npm: "npx",
  yarn: "yarn",
  bun: "bunx",
};

/**
 * Rewrites a template workflow's `pnpm <script>` and `pnpm exec <bin>`
 * commands for `pm`.
 */
export function rewriteCommands(content: string, pm: PackageManager): string {
  return content.replace(
    /^(\s*run: )pnpm (exec )?([\w:-]+)/gm,
    (_, prefix: string, exec: string | undefined, name: string) =>
      prefix + (exec ? `${EXEC[pm]} ${name}` : runScript(pm, name)),
  );
}
