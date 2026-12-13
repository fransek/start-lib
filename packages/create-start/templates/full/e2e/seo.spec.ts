import { expect, test } from "@playwright/test";

test("serves robots.txt and the sitemap", async ({ request, baseURL }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain(`Sitemap: ${baseURL}/sitemap.xml`);

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()["content-type"]).toContain("xml");

  // `sitemapPaths` is hand-kept, so a page removed without its entry would
  // otherwise only show up as a crawler's 404.
  const urls = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)];
  expect(urls.length).toBeGreaterThan(0);
  for (const [, url] of urls) {
    const page = await request.get(new URL(url).pathname);
    expect(page.status(), url).toBe(200);
  }
});
