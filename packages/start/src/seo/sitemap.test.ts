import { describe, expect, it, vi } from "vitest";
import config from "../app/config";
import { robotsHandler, sitemapHandler } from "./sitemap";

const origin = "https://example.com";

vi.mock("./origin", () => ({ getOrigin: () => origin }));

describe("sitemapHandler", () => {
  it("lists the config's paths at the request's origin", async () => {
    const response = sitemapHandler();
    expect(response.headers.get("content-type")).toContain("application/xml");
    expect(response.headers.get("cache-control")).toContain("s-maxage");
    const xml = await response.text();
    expect(xml.match(/<url>/g)?.length).toBeGreaterThanOrEqual(
      config.sitemapPaths.length,
    );
    expect(xml).toContain(`<loc>${origin}/</loc>`);
  });
});

describe("robotsHandler", () => {
  it("points crawlers at the sitemap on the request's origin", async () => {
    const response = robotsHandler();
    expect(response.headers.get("content-type")).toContain("text/plain");
    expect(await response.text()).toContain(`Sitemap: ${origin}/sitemap.xml`);
  });
});
