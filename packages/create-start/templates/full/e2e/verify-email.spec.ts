import { expect, test } from "@playwright/test";

test("leads the verification link to its own page", async ({ page }) => {
  const email = `e2e-${crypto.randomUUID()}@example.com`;

  await page.goto("/en/sign-in?mode=sign-up");
  await page.getByLabel("Name").fill("E2E");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct horse battery staple");
  const signUp = page.waitForRequest("**/sign-up/email");
  await page.getByRole("button", { name: "Create account" }).click();
  const { callbackURL } = (await signUp).postDataJSON() as {
    callbackURL: string;
  };
  expect(callbackURL).toMatch(/\/verify-email$/);
  // Without Resend the link is mailed to the console but not required, so
  // sign-up has signed this browser in, and the sign-in page would send it
  // home.
  await expect(
    page.getByRole("button", { name: "Account menu for E2E" }),
  ).toBeVisible();
  await page.context().clearCookies();

  // The emailed link with a token Better Auth rejects. A valid one is a JWT
  // signed with the server's secret, which goes only to the server's console,
  // so this follows the failing path through the same redirect.
  await page.goto(
    `/api/auth/verify-email?token=not-a-token&callbackURL=${encodeURIComponent(callbackURL)}`,
  );
  await expect(page).toHaveURL(/\/verify-email\?error=/);
  await expect(
    page.getByRole("heading", { name: "This link didn't work" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Go to sign in" }).click();
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
});

test("confirms a verified address", async ({ page }) => {
  await page.goto("/en/verify-email");
  await expect(
    page.getByRole("heading", { name: "Your email is verified" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/$/);
});
