import { afterEach, describe, expect, it, vi } from "vitest";
import { enabledFeatures } from "../app/enabled-features";
import { contentSecurityPolicy, withSecurityHeaders } from "./headers";

const html = () =>
  new Response("<!doctype html>", {
    headers: { "content-type": "text/html; charset=utf-8" },
  });

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("contentSecurityPolicy", () => {
  it("lets scripts run only with the nonce", () => {
    const policy = contentSecurityPolicy("abc123", false);

    expect(policy).toContain("script-src 'nonce-abc123' 'strict-dynamic'");
    expect(policy).toContain("object-src 'none'");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).not.toContain("vercel.live");
  });

  it("lets the page reach PostHog only with analytics on", () => {
    expect(contentSecurityPolicy("n")).toContain("https://*.posthog.com");

    enabledFeatures.analytics = false;
    try {
      expect(contentSecurityPolicy("n")).not.toContain("posthog");
    } finally {
      enabledFeatures.analytics = true;
    }
  });

  it("lets the Vercel toolbar load on a preview", () => {
    const policy = contentSecurityPolicy("abc123", true);
    const scripts = policy
      .split("; ")
      .find((directive) => directive.startsWith("script-src "));

    expect(scripts).toContain("'nonce-abc123'");
    expect(scripts).toContain("https://vercel.live");
    expect(scripts).not.toContain("'strict-dynamic'");
    // Without 'strict-dynamic' it is no longer ignored, and admits any host.
    expect(scripts).not.toMatch(/ https:( |$)/);
    expect(policy).toContain("frame-src 'self' https://vercel.live");
    expect(policy).toContain("wss://ws-us3.pusher.com");
  });
});

describe("withSecurityHeaders", () => {
  it("adds the policy to a document in a production build", () => {
    vi.stubEnv("DEV", false);

    const res = withSecurityHeaders(html(), "abc123");

    expect(res.headers.get("content-security-policy")).toContain(
      "'nonce-abc123'",
    );
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("leaves the policy off under the dev server", () => {
    vi.stubEnv("DEV", true);

    const res = withSecurityHeaders(html(), "abc123");

    expect(res.headers.get("content-security-policy")).toBeNull();
    expect(res.headers.get("x-frame-options")).toBe("DENY");
  });

  it("adds no policy to an API response", () => {
    vi.stubEnv("DEV", false);

    const res = withSecurityHeaders(Response.json({}), "abc123");

    expect(res.headers.get("content-security-policy")).toBeNull();
    expect(res.headers.get("referrer-policy")).toBe(
      "strict-origin-when-cross-origin",
    );
  });

  it("keeps a document out of shared caches", () => {
    const res = withSecurityHeaders(html(), "abc123");

    expect(res.headers.get("cache-control")).toBe("private, no-cache");
  });

  it("keeps a document's own Cache-Control", () => {
    const page = html();
    page.headers.set("cache-control", "public, s-maxage=60");

    const res = withSecurityHeaders(page, "abc123");

    expect(res.headers.get("cache-control")).toBe("public, s-maxage=60");
  });

  it("leaves the caching of other responses to them", () => {
    const res = withSecurityHeaders(Response.json({}), "abc123");

    expect(res.headers.get("cache-control")).toBeNull();
  });

  it("keeps the status and every cookie of the original", () => {
    const headers = new Headers({ location: "/en" });
    headers.append("set-cookie", "a=1");
    headers.append("set-cookie", "b=2");

    const res = withSecurityHeaders(
      new Response(null, { status: 307, headers }),
      "abc123",
    );

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("/en");
    expect(res.headers.getSetCookie()).toEqual(["a=1", "b=2"]);
  });
});
