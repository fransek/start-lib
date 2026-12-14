import { expect, test } from "./fixtures";

test("serves robots.txt and the sitemap", async ({ request, baseURL }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain(`Sitemap: ${baseURL}/sitemap.xml`);

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()["content-type"]).toContain("xml");

  // The sitemap's paths are hand-kept, so a page removed without its entry would
  // otherwise only show up as a crawler's 404.
  const urls = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)];
  expect(urls.length).toBeGreaterThan(0);
  for (const [, url] of urls) {
    const page = await request.get(new URL(url).pathname);
    expect(page.status(), url).toBe(200);
  }
});

test("serves the web app manifest and its icons", async ({ request }) => {
  const response = await request.get("/site.webmanifest");
  expect(response.status()).toBe(200);
  const manifest = (await response.json()) as { icons: { src: string }[] };
  for (const src of ["/favicon.svg", ...manifest.icons.map((i) => i.src)]) {
    expect((await request.get(src)).status(), src).toBe(200);
  }
});

test("canonicalizes a page reached by client-side navigation to its own origin", async ({
  page,
  baseURL,
}) => {
  await page.goto("/");
  await page.getByRole("banner").getByRole("link", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/sign-in");

  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${baseURL}/sign-in`,
  );
});
