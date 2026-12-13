import { expect, test } from "@playwright/test";

test("ticks and deletes todos, and keeps both after a reload", async ({
  page,
}) => {
  await page.goto("/en/sign-in?mode=sign-up");
  await page.getByLabel("Name").fill("E2E");
  await page.getByLabel("Email").fill(`e2e-${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Password").fill("correct horse battery staple");
  await page.getByRole("button", { name: "Create account" }).click();

  for (const title of ["Keep me", "Delete me"]) {
    await page.getByLabel("New todo").fill(title);
    await page.getByRole("button", { name: "Add" }).click();
    await expect(page.getByText(title)).toBeVisible();
  }
  await expect(page.getByLabel("New todo")).toHaveValue("");

  // Each change waits for its request: they show before the server answers.
  await Promise.all([
    page.waitForResponse((res) => res.request().method() === "PATCH"),
    page.getByRole("checkbox", { name: 'Mark "Keep me" as done' }).click(),
  ]);
  await Promise.all([
    page.waitForResponse((res) => res.request().method() === "DELETE"),
    page.getByRole("button", { name: 'Delete "Delete me"' }).click(),
  ]);
  await expect(page.getByText("Delete me")).toHaveCount(0);

  await page.reload();

  await expect(
    page.getByRole("checkbox", { name: 'Mark "Keep me" as done' }),
  ).toBeChecked();
  await expect(page.getByText("Delete me")).toHaveCount(0);
  await expect(page.getByText("0 items left")).toBeVisible();
});
