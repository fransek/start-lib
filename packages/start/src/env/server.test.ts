import { describe, expect, it } from "vitest";
import { parseServerEnv } from "./server";

const DATABASE_URL = "postgres://user:password@localhost:5432/postgres";
const SECRET = "a".repeat(32);

describe("parseServerEnv", () => {
  it("needs only DATABASE_URL outside production", () => {
    expect(parseServerEnv({ DATABASE_URL })).toEqual({ DATABASE_URL });
  });

  it("treats blank optional variables as unset", () => {
    const env = parseServerEnv({
      DATABASE_URL,
      BETTER_AUTH_SECRET: "",
      POSTHOG_KEY: "",
      POSTHOG_HOST: "",
    });

    expect(env.BETTER_AUTH_SECRET).toBeUndefined();
    expect(env.POSTHOG_KEY).toBeUndefined();
    expect(env.POSTHOG_HOST).toBeUndefined();
  });

  it("needs nothing without auth, in production too", () => {
    const features = { auth: false };
    expect(parseServerEnv({}, features)).toEqual({});
    expect(parseServerEnv({ NODE_ENV: "production" }, features)).toEqual({
      NODE_ENV: "production",
    });
  });

  it("still checks DATABASE_URL without auth when it is set", () => {
    expect(() =>
      parseServerEnv({ DATABASE_URL: "not a url" }, { auth: false }),
    ).toThrow(/DATABASE_URL/);
  });

  it("requires BETTER_AUTH_SECRET in production", () => {
    expect(() =>
      parseServerEnv({ NODE_ENV: "production", DATABASE_URL }),
    ).toThrow(/BETTER_AUTH_SECRET/);
    expect(
      parseServerEnv({
        NODE_ENV: "production",
        DATABASE_URL,
        BETTER_AUTH_SECRET: SECRET,
      }).BETTER_AUTH_SECRET,
    ).toBe(SECRET);
  });

  it("lists every invalid variable in one error", () => {
    let message = "";
    try {
      parseServerEnv({
        NODE_ENV: "production",
        BETTER_AUTH_SECRET: "short",
        POSTHOG_HOST: "not a url",
      });
    } catch (e) {
      message = (e as Error).message;
    }

    expect(message).toContain("DATABASE_URL");
    expect(message).toContain("BETTER_AUTH_SECRET");
    expect(message).toContain("POSTHOG_HOST");
  });

  it("does not echo the values it rejects", () => {
    expect(() =>
      parseServerEnv({ DATABASE_URL, BETTER_AUTH_SECRET: "hunter2" }),
    ).toThrow(
      expect.objectContaining({
        message: expect.not.stringContaining("hunter2"),
      }),
    );
  });

  it("accepts the optional email variables as a pair", () => {
    const env = parseServerEnv({
      DATABASE_URL,
      RESEND_API_KEY: "re_test",
      EMAIL_FROM: "App <hello@example.com>",
    });

    expect(env.RESEND_API_KEY).toBe("re_test");
  });

  it("rejects half of the pair, naming the missing half", () => {
    expect(() =>
      parseServerEnv({ DATABASE_URL, RESEND_API_KEY: "re_test" }),
    ).toThrow(/EMAIL_FROM: missing/);
  });

  it("takes Redis from the Vercel Marketplace's variable names", () => {
    const env = parseServerEnv({
      DATABASE_URL,
      KV_REST_API_URL: "https://kv.upstash.io",
      KV_REST_API_TOKEN: "kv_token",
    });

    expect(env.UPSTASH_REDIS_REST_URL).toBe("https://kv.upstash.io");
    expect(env.UPSTASH_REDIS_REST_TOKEN).toBe("kv_token");
  });

  it("prefers the UPSTASH_* pair when both are set", () => {
    const env = parseServerEnv({
      DATABASE_URL,
      UPSTASH_REDIS_REST_URL: "https://own.upstash.io",
      UPSTASH_REDIS_REST_TOKEN: "own_token",
      KV_REST_API_URL: "https://kv.upstash.io",
      KV_REST_API_TOKEN: "kv_token",
    });

    expect(env.UPSTASH_REDIS_REST_URL).toBe("https://own.upstash.io");
    expect(env.UPSTASH_REDIS_REST_TOKEN).toBe("own_token");
  });

  it("names a malformed Marketplace variable, not the pair it fills", () => {
    expect(() =>
      parseServerEnv({
        DATABASE_URL,
        KV_REST_API_URL: "not a url",
        KV_REST_API_TOKEN: "kv_token",
      }),
    ).toThrow(/KV_REST_API_URL/);
  });
});
