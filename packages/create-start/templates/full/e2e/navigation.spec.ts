import { expect, test } from "./fixtures";

// Signed in, the header's links are covered by auth.spec.ts.

test("names the app in the footer", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("contentinfo")).toContainText("Start app");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("navigates from the drawer and closes it", async ({ page }) => {
    await page.goto("/en/sign-in");
    await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();

    await page.getByRole("button", { name: "Open menu" }).click();
    const drawer = page.getByRole("dialog");
    await expect(
      drawer.getByRole("group", { name: "Colour theme" }),
    ).toBeVisible();
    await drawer.getByRole("link", { name: "Home" }).click();

    await expect(page).toHaveURL("/");
    await expect(drawer).toBeHidden();
  });
});
