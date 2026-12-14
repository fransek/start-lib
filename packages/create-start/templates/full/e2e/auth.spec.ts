import { expect, test } from "@playwright/test";

// Also covers the todos: Better Auth allows three sign-ups in ten seconds and
// the suite already makes three, so a spec of their own would go flaky.
test("signs up, keeps todos, signs out and back in", async ({ page }) => {
  // Unique per run, since the database keeps the accounts.
  const email = `e2e-${crypto.randomUUID()}@example.com`;
  const password = "correct horse battery staple";

  await page.goto("/en/sign-in");
  await page.getByRole("link", { name: "No account yet? Create one" }).click();
  await page.getByLabel("Name").fill("E2E");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();

  const accountMenu = page.getByRole("button", {
    name: "Account menu for E2E",
  });
  await expect(accountMenu).toBeVisible();
  for (const title of ["Write a test", "Delete me"]) {
    await page.getByLabel("New todo").fill(title);
    await page.getByRole("button", { name: "Add" }).click();
    await expect(page.getByText(title)).toBeVisible();
  }
  await expect(page.getByLabel("New todo")).toHaveValue("");

  // Each change waits for its request: they show before the server answers.
  await Promise.all([
    page.waitForResponse((res) => res.request().method() === "PATCH"),
    page.getByRole("checkbox", { name: 'Mark "Write a test" as done' }).click(),
  ]);
  await Promise.all([
    page.waitForResponse((res) => res.request().method() === "DELETE"),
    page.getByRole("button", { name: 'Delete "Delete me"' }).click(),
  ]);
  await expect(page.getByText("Delete me")).toHaveCount(0);

  await accountMenu.click();
  await expect(page.getByRole("menu")).toContainText(email);
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "Account" })).toBeHidden();
  await page.getByRole("banner").getByRole("link", { name: "Sign in" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(accountMenu).toBeVisible();
  await expect(
    page.getByRole("checkbox", { name: 'Mark "Write a test" as done' }),
  ).toBeChecked();
  await expect(page.getByText("Delete me")).toHaveCount(0);
  await expect(page.getByText("0 items left")).toBeVisible();

  await nav.getByRole("link", { name: "Account" }).click();
  await expect(
    page.getByRole("heading", { name: "Your account" }),
  ).toBeVisible();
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

test("sends a signed-out visitor through sign-in and back", async ({
  page,
}) => {
  const email = `e2e-${crypto.randomUUID()}@example.com`;

  await page.goto("/en/account");
  await expect(page).toHaveURL(/\/sign-in\?redirect=%2Fen%2Faccount$/);

  // Switching to sign-up keeps the way back.
  await page.getByRole("link", { name: "No account yet? Create one" }).click();
  await page.getByLabel("Name").fill("E2E");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct horse battery staple");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL(/\/account$/);
  await expect(
    page.getByRole("heading", { name: "Your account" }),
  ).toBeVisible();

  // Signed in, the sign-in page sends the visitor straight on.
  await page.goto("/en/sign-in?redirect=%2Fen%2Faccount");
  await expect(page).toHaveURL(/\/account$/);
});

test("never redirects off the site after signing in", async ({ page }) => {
  const email = `e2e-${crypto.randomUUID()}@example.com`;

  await page.goto("/en/sign-in?mode=sign-up&redirect=%2F%2Fevil.example");
  await page.getByLabel("Name").fill("E2E");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct horse battery staple");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("button", { name: "Account menu for E2E" }),
  ).toBeVisible();
});

// The suite's server is a production build without Resend, which has no way
// to send a reset link; password-reset.spec.ts covers the reset itself.
test("offers no password reset without email", async ({ page }) => {
  await page.goto("/en/sign-in?mode=forgot-password");
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
  await expect(page.getByText("Forgot your password?")).toHaveCount(0);

  const response = await page.request.post("/api/auth/request-password-reset", {
    data: { email: "nobody@example.com", redirectTo: "/reset-password" },
  });
  expect(response.ok()).toBe(false);
});

test("says the credentials are wrong when sign-in fails", async ({ page }) => {
  await page.goto("/en/sign-in");
  await page.getByLabel("Email").fill(`e2e-${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByRole("alert")).toContainText(
    "Invalid email or password.",
  );
});

test("explains what is missing before asking the server", async ({ page }) => {
  await page.goto("/en/sign-in?mode=sign-up");
  await page.getByLabel("Email").fill("not an address");
  // A click from the field, not Enter: the blur it starts shows the
  // password's error, and the button must still be under the pointer.
  await page.getByLabel("Password").fill("short");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page.getByText("Enter your name")).toBeVisible();
  await expect(page.getByText("Enter a valid email address")).toBeVisible();
  await expect(page.getByText("Use at least 8 characters")).toBeVisible();
  await expect(page.getByLabel("Name")).toBeFocused();
});
