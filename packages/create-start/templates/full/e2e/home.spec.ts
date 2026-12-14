import { expect, test } from "./fixtures";

test("invites a visitor to create an account", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Create an account" }).click();
  await expect(page).toHaveURL(/\/sign-in\?mode=sign-up$/);
  await expect(
    page.getByRole("heading", { name: "Create an account" }),
  ).toBeVisible();
});

test("answers an unknown page with 404, named after the site", async ({
  page,
}) => {
  const response = await page.goto("/no-such-page");

  expect(response?.status()).toBe(404);
  await expect(page).toHaveTitle("Start app");
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute(
    "content",
    "en_US",
  );
});
