import { expect, test } from "@playwright/test";

test("greets the visitor", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByText("Hello, world!")).toBeVisible();
});

test("shows an error the API returns", async ({ page }) => {
  await page.goto("/?name=error");

  await expect(page.getByRole("alert")).toBeVisible();
});
