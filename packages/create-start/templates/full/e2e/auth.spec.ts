import { expect, test } from "@playwright/test";

test("signs up, keeps a todo, signs out and back in", async ({ page }) => {
  // Unique per run, since the database keeps the accounts.
  const email = `e2e-${crypto.randomUUID()}@example.com`;
  const password = "correct horse battery staple";

  await page.goto("/en/sign-in");
  await page
    .getByRole("button", { name: "No account yet? Create one" })
    .click();
  await page.getByLabel("Name").fill("E2E");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page.getByText(email)).toBeVisible();
  await page.getByLabel("New todo").fill("Write a test");
  await page.getByRole("button", { name: "Add" }).click();
  await expect(page.getByText("Write a test")).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("banner").getByRole("link", { name: "Sign in" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByText("Write a test")).toBeVisible();
});
