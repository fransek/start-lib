import { describe, expect, it } from "vitest";
import { rewriteCommands, setupAction } from "./ci";
import { packageManagers } from "./package-manager";

const workflow = `steps:
  - name: Run lint
    run: pnpm lint
  - name: Install Playwright browser
    run: pnpm exec playwright install --with-deps chromium
  - name: Run end-to-end tests
    run: pnpm test:e2e
`;

describe("rewriteCommands", () => {
  it("leaves a pnpm workflow as it is", () => {
    expect(rewriteCommands(workflow, "pnpm")).toBe(workflow);
  });

  it.each([
    ["npm", "npm run lint", "npx playwright", "npm run test:e2e"],
    ["yarn", "yarn lint", "yarn playwright", "yarn test:e2e"],
    ["bun", "bun run lint", "bunx playwright", "bun run test:e2e"],
  ] as const)("fits the commands to %s", (pm, script, exec, colon) => {
    const result = rewriteCommands(workflow, pm);
    expect(result).toContain(`run: ${script}\n`);
    expect(result).toContain(`run: ${exec} install --with-deps chromium\n`);
    expect(result).toContain(`run: ${colon}\n`);
    expect(result).not.toContain("pnpm");
  });
});

describe("setupAction", () => {
  it.each(packageManagers)("installs the locked dependencies with %s", (pm) => {
    const action = setupAction(pm);
    expect(action).toContain("using: composite");
    expect(action).toContain("node-version-file: .nvmrc");
    expect(action).toMatch(/run: (pnpm|npm|yarn|bun) (install|ci)/);
  });

  it("installs the pnpm release that wrote the lockfile, where known", () => {
    expect(setupAction("pnpm", "12")).toContain("version: 12\n");
    expect(setupAction("pnpm")).toContain("version: latest\n");
  });
});
