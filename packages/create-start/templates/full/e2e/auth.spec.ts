import { expect, test } from "@playwright/test";

test("signs up, out and back in", async ({ page }) => {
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

  await expect(page.getByText(`Signed in as ${email}.`)).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("link", { name: "Sign in" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByText(`Signed in as ${email}.`)).toBeVisible();
});
