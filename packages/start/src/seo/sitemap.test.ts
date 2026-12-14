import { describe, expect, it, vi } from "vitest";
import { LOCALES } from "../i18n/config";
import { robotsHandler, sitemapHandler } from "./sitemap";

const origin = "https://example.com";

vi.mock("./origin", () => ({ getOrigin: () => origin }));

describe("sitemapHandler", () => {
  it("lists the given paths at the request's origin", async () => {
    const response = sitemapHandler({ paths: ["/", "/about"] })();
    expect(response.headers.get("content-type")).toContain("application/xml");
    expect(response.headers.get("cache-control")).toContain("s-maxage");
    const xml = await response.text();
    expect(xml.match(/<url>/g)).toHaveLength(2 * LOCALES.length);
    expect(xml).toContain(`<loc>${origin}/</loc>`);
    expect(xml).toContain(`<loc>${origin}/about</loc>`);
  });
});

describe("robotsHandler", () => {
  it("points crawlers at the sitemap on the request's origin", async () => {
    const response = robotsHandler()();
    expect(response.headers.get("content-type")).toContain("text/plain");
    const body = await response.text();
    expect(body).toContain(`Sitemap: ${origin}/sitemap.xml`);
    expect(body).toContain("Disallow: /api/\n");
  });

  it("disallows the given prefixes instead of the API", async () => {
    const body = await robotsHandler({
      disallow: ["/admin/", "/api/"],
    })().text();
    expect(body).toContain("Disallow: /admin/\nDisallow: /api/\n");
  });
});
