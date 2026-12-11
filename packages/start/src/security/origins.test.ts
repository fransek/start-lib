import { describe, expect, it, vi } from "vitest";
import type { ServerEnv } from "../env/server";

const env: Partial<ServerEnv> = {};

vi.mock("../env/server", () => ({ serverEnv: env }));

// Both are computed when the module loads, so each case loads it afresh
// against the environment it sets up.
async function load(next: Partial<ServerEnv>) {
  for (const key of Object.keys(env)) delete env[key as keyof ServerEnv];
  Object.assign(env, next);
  vi.resetModules();
  return import("./origins");
}

const vercel = {
  VERCEL_URL: "start-abc123.vercel.app",
  VERCEL_BRANCH_URL: "start-git-main.vercel.app",
  VERCEL_PROJECT_PRODUCTION_URL: "start.example.com",
} as const;

describe("baseURL", () => {
  it("is the production domain in production, whatever BETTER_AUTH_URL says", async () => {
    const { baseURL } = await load({
      ...vercel,
      VERCEL_ENV: "production",
      BETTER_AUTH_URL: "https://elsewhere.example.com",
    });

    expect(baseURL).toBe("https://start.example.com");
  });

  it("is the deployment itself on a preview, not production", async () => {
    const { baseURL } = await load({ ...vercel, VERCEL_ENV: "preview" });

    expect(baseURL).toBe("https://start-abc123.vercel.app");
  });

  it("prefers BETTER_AUTH_URL outside production", async () => {
    const { baseURL } = await load({
      ...vercel,
      VERCEL_ENV: "preview",
      BETTER_AUTH_URL: "https://preview.example.com",
    });

    expect(baseURL).toBe("https://preview.example.com");
  });

  it("falls back to the dev server's origin off Vercel", async () => {
    const { baseURL } = await load({});

    expect(baseURL).toBe("http://localhost:3000");
  });
});

describe("trustedOrigins", () => {
  it("lists every origin a Vercel deployment is reached on", async () => {
    const { trustedOrigins } = await load({ ...vercel, VERCEL_ENV: "preview" });

    expect(new Set(trustedOrigins)).toEqual(
      new Set([
        "https://start-abc123.vercel.app",
        "https://start-git-main.vercel.app",
        "https://start.example.com",
      ]),
    );
  });

  it("is only the base URL off Vercel", async () => {
    const { trustedOrigins } = await load({
      BETTER_AUTH_URL: "http://localhost:3100",
    });

    expect(trustedOrigins).toEqual(["http://localhost:3100"]);
  });
});

describe("authBaseURL", () => {
  it("resolves any localhost port on a dev server without BETTER_AUTH_URL", async () => {
    const { authBaseURL } = await load({ NODE_ENV: "development" });

    expect(authBaseURL).toEqual({
      allowedHosts: ["localhost:*", "127.0.0.1:*"],
      protocol: "http",
      fallback: "http://localhost:3000",
    });
  });

  it("is the fixed base URL once BETTER_AUTH_URL is set", async () => {
    const { authBaseURL } = await load({
      NODE_ENV: "development",
      BETTER_AUTH_URL: "http://localhost:3100",
    });

    expect(authBaseURL).toBe("http://localhost:3100");
  });

  it("is the fixed base URL outside development", async () => {
    const { authBaseURL } = await load({ NODE_ENV: "production" });

    expect(authBaseURL).toBe("http://localhost:3000");
  });
});
