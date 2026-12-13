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
