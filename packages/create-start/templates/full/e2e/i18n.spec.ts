import { expect, test } from "./fixtures";

test("serves the default locale without a prefix", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(page).toHaveURL("/sign-in");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("drops the default locale's prefix", async ({ page }) => {
  await page.goto("/en/sign-in?mode=sign-up");
  await expect(page).toHaveURL("/sign-in?mode=sign-up");
});

test.describe("for a browser asking for a locale the site lacks", () => {
  test.use({ locale: "sv-SE" });

  test("serves the default locale", async ({ page }) => {
    await page.goto("/sign-in");
    await expect(page).toHaveURL("/sign-in");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});

test("redirects a doubled slash after the default locale's prefix", async ({
  request,
}) => {
  for (const [path, location] of [
    ["/en//sign-in", "/sign-in"],
    ["/en//example.com/x", "/example.com/x"],
  ]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(307);
    expect(response.headers().location, path).toBe(location);
  }
});

test("sends the page's locale with an API call", async ({ page }) => {
  await page.goto("/sign-in");
  // The home page's loader, which runs in the browser once the page has
  // hydrated. Better Auth's own calls go through its client rather than the
  // RPC client, so they do not count.
  const call = page.waitForRequest((request) => {
    const { pathname } = new URL(request.url());
    return pathname.startsWith("/api/") && !pathname.startsWith("/api/auth/");
  });
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Home" })
    .click();
  expect((await call).headers()["x-locale"]).toBe("en");
});
