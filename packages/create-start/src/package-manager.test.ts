import { describe, expect, it } from "vitest";
import {
  detectMajorVersion,
  detectPackageManager,
  runScript,
} from "./package-manager";

describe("detectPackageManager", () => {
  it("reads the user agent", () => {
    expect(detectPackageManager("pnpm/12.0.0 npm/? node/v24.0.0")).toBe("pnpm");
    expect(detectPackageManager("yarn/4.9.0 npm/? node/v24.0.0")).toBe("yarn");
    expect(detectPackageManager("bun/1.3.0 npm/? node/v24.0.0")).toBe("bun");
  });

  it("falls back to npm", () => {
    expect(detectPackageManager(undefined)).toBe("npm");
    expect(detectPackageManager("deno/2.0.0")).toBe("npm");
  });
});

describe("runScript", () => {
  it("adds `run` where the package manager needs it", () => {
    expect(runScript("npm", "dev")).toBe("npm run dev");
    expect(runScript("pnpm", "dev")).toBe("pnpm dev");
  });
});

describe("detectMajorVersion", () => {
  it("reads the major version of the package manager that ran the CLI", () => {
    expect(detectMajorVersion("pnpm/12.29.0 npm/? node/v24.0.0", "pnpm")).toBe(
      "12",
    );
  });

  it("knows nothing of another package manager", () => {
    expect(
      detectMajorVersion("npm/10.9.0 node/v24.0.0", "pnpm"),
    ).toBeUndefined();
    expect(detectMajorVersion(undefined, "pnpm")).toBeUndefined();
  });
});
