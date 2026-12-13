import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import pg from "pg";

const password = "correct horse battery staple";

/** Signs up through the API, which leaves the page's browser signed in. */
async function signUp(page: Page) {
  const email = `e2e-${crypto.randomUUID()}@example.com`;
  const response = await page.request.post("/api/auth/sign-up/email", {
    data: { name: "E2E", email, password },
    // Better Auth refuses a request with cookies but no Origin, and
    // `page.request` sends none of its own.
    headers: { origin: test.info().project.use.baseURL! },
  });
  expect(response.ok(), await response.text()).toBe(true);
  return email;
}

/**
 * The token Better Auth stored for the address's latest reset request. The
 * email that carries it goes to the server's console here, so the test reads
 * it where the server keeps it instead.
 */
async function latestResetToken(email: string) {
  const client = new pg.Client({
    connectionString: process.env.E2E_DATABASE_URL,
  });
  await client.connect();
  try {
    const { rows } = await client.query<{ identifier: string }>(
      `select v.identifier from verification v
       join "user" u on u.id = v.value
       where u.email = $1 and v.identifier like 'reset-password:%'
       order by v.created_at desc limit 1`,
      [email],
    );
    return rows[0]?.identifier.slice("reset-password:".length);
  } finally {
    await client.end();
  }
}

test("resets a forgotten password from the emailed link", async ({ page }) => {
  const email = await signUp(page);
  await page.context().clearCookies();

  await page.goto("/en/sign-in");
  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await expect(page).toHaveURL(/\/sign-in\?mode=forgot-password$/);
  await page.getByLabel("Email").fill(email);
  const resetRequest = page.waitForRequest("**/request-password-reset");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("a reset link is on its way")).toBeVisible();
  // Where the emailed link leads once Better Auth has checked its token.
  const { redirectTo } = (await resetRequest).postDataJSON() as {
    redirectTo: string;
  };

  const token = await latestResetToken(email);
  expect(token).toBeTruthy();

  // The emailed link: Better Auth checks the token and redirects.
  await page.goto(
    `/api/auth/reset-password/${token}?callbackURL=${encodeURIComponent(redirectTo)}`,
  );
  // Out of the address bar, where analytics and `Referer` would pick it up.
  await expect(page).toHaveURL(/\/reset-password$/);
  await page.getByLabel("New password").fill("a-new-password");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByText("Your password has been changed")).toBeVisible();

  await page.getByLabel("Email").fill(email);
  // Exact, since the toast above also mentions a password.
  await page.getByLabel("Password", { exact: true }).fill("a-new-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(
    page.getByRole("button", { name: "Account menu for E2E" }),
  ).toBeVisible();
});

test("explains an expired reset link", async ({ page }) => {
  await page.goto("/en/reset-password?error=INVALID_TOKEN");
  await expect(
    page.getByRole("heading", { name: "This link has expired" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Ask for a new link" }).click();
  await expect(
    page.getByRole("heading", { name: "Reset your password" }),
  ).toBeVisible();
});

test("signs out the browser that resets the password", async ({ page }) => {
  const email = await signUp(page);
  const response = await page.request.post("/api/auth/request-password-reset", {
    data: { email, redirectTo: "/reset-password" },
    headers: { origin: test.info().project.use.baseURL! },
  });
  expect(response.ok(), await response.text()).toBe(true);
  const token = await latestResetToken(email);
  expect(token).toBeTruthy();

  await page.goto(`/en/reset-password?token=${token}`);
  await page.getByLabel("New password").fill("a-new-password");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);

  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
  await expect(page.getByText(email)).toBeHidden();
});
