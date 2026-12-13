import { expect, test } from "@playwright/test";

test("invites a visitor to create an account", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Create an account" }).click();
  await expect(page).toHaveURL(/\/sign-in\?mode=sign-up$/);
  await expect(
    page.getByRole("heading", { name: "Create an account" }),
  ).toBeVisible();
});

test("names the site on a page that sets no title, and its locale", async ({
  page,
}) => {
  await page.goto("/no-such-page");

  await expect(page).toHaveTitle("Start app");
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute(
    "content",
    "en_US",
  );
});
