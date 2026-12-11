import { expect, test } from "@playwright/test";

test("signs up, keeps a todo, signs out and back in", async ({ page }) => {
  // Unique per run, since the database keeps the accounts.
  const email = `e2e-${crypto.randomUUID()}@example.com`;
  const password = "correct horse battery staple";

  await page.goto("/en/sign-in");
  await page.getByRole("link", { name: "No account yet? Create one" }).click();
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

test("keeps the form's mode in the URL", async ({ page }) => {
  await page.goto("/en/sign-in");
  await page.getByLabel("Email").fill("someone@example.com");
  await page.getByRole("link", { name: "No account yet? Create one" }).click();

  await expect(page).toHaveURL(/\/sign-in\?mode=sign-up$/);
  await expect(page.getByLabel("Name")).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue("someone@example.com");

  await page.goBack();
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByLabel("Name")).toBeHidden();

  await page.goForward();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Create an account" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Have an account? Sign in" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);

  await page.goto("/en/sign-in?mode=nonsense");
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
});
