import { clientAddress, expect, signUp, test } from "./fixtures";

const heroTitle = "A full-stack app, ready to build on";

test("keeps a todo across a reload, ticks it off, then deletes it", async ({
  page,
  user,
}) => {
  const title = `A todo from ${user.name}`;

  await page.goto("/");
  await page.getByLabel("New todo").fill(title);
  await page.getByRole("button", { name: "Add" }).click();
  await expect(page.getByText(title)).toBeVisible();
  await expect(page.getByLabel("New todo")).toHaveValue("");
  await expect(page.getByText("1 item left")).toBeVisible();

  await page.reload();
  await expect(page.getByText(title)).toBeVisible();

  const toggle = page.getByRole("checkbox", {
    name: `Mark "${title}" as done`,
  });
  // Each change waits for its request: they show before the server answers.
  await Promise.all([
    page.waitForResponse((res) => res.request().method() === "PATCH"),
    toggle.click(),
  ]);
  await expect(toggle).toBeChecked();
  await expect(page.getByText("0 items left")).toBeVisible();

  await page.reload();
  await expect(toggle).toBeChecked();

  await Promise.all([
    page.waitForResponse((res) => res.request().method() === "DELETE"),
    page.getByRole("button", { name: `Delete "${title}"` }).click(),
  ]);
  await expect(page.getByText(title)).toHaveCount(0);

  await page.reload();
  await expect(page.getByText("Nothing to do yet")).toBeVisible();
});

test("shows a user only their own todos", async ({ page, user, browser }) => {
  const title = `Private to ${user.name}`;
  await page.goto("/");
  await page.getByLabel("New todo").fill(title);
  await page.getByRole("button", { name: "Add" }).click();
  await expect(page.getByText(title)).toBeVisible();

  const context = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    extraHTTPHeaders: { "x-forwarded-for": clientAddress() },
  });
  const other = await context.newPage();
  await signUp(other);
  await other.goto("/");
  await expect(other.getByText("Nothing to do yet")).toBeVisible();
  await context.close();
});

test("asks a signed-out visitor to create an account", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: heroTitle })).toBeVisible();
  await expect(page.getByLabel("New todo")).toHaveCount(0);
});

test("takes the todos off screen on sign-out", async ({ page, user }) => {
  const title = `Gone after ${user.name} signs out`;
  await page.goto("/");
  await page.getByLabel("New todo").fill(title);
  await page.getByRole("button", { name: "Add" }).click();
  await expect(page.getByText(title)).toBeVisible();

  await page
    .getByRole("button", { name: `Account menu for ${user.name}` })
    .click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();

  await expect(page.getByRole("heading", { name: heroTitle })).toBeVisible();
  await expect(page.getByText(title)).toHaveCount(0);
});

test("refuses a signed-out write", async ({ request }) => {
  const response = await request.post("/api/todos", {
    data: { title: "Hello" },
  });
  expect(response.status()).toBe(401);
});

test("shows a todo added since the list was cached on returning to it", async ({
  page,
  user,
}) => {
  const nav = page.getByRole("navigation", { name: "Main" });
  const add = async (title: string) => {
    await page.getByLabel("New todo").fill(title);
    await page.getByRole("button", { name: "Add" }).click();
    await expect(page.getByText(title)).toBeVisible();
  };

  // The server rendered the first list, so only a navigation home caches it.
  await page.goto("/");
  await add(`First from ${user.name}`);
  await nav.getByRole("link", { name: "Account" }).click();
  await expect(page).toHaveURL("/account");
  await nav.getByRole("link", { name: "Home" }).click();
  await expect(page.getByText(`First from ${user.name}`)).toBeVisible();

  await add(`Second from ${user.name}`);
  await nav.getByRole("link", { name: "Account" }).click();
  await expect(page).toHaveURL("/account");
  await nav.getByRole("link", { name: "Home" }).click();

  await expect(page.getByText(`Second from ${user.name}`)).toBeVisible();
});
