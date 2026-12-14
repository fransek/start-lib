import { expect, newUserDetails, test } from "./fixtures";

test("serves pages with a nonce-based content security policy", async ({
  page,
}) => {
  const response = await page.goto("/");

  const policy = await response!.headerValue("content-security-policy");
  const nonce = /'nonce-([^']+)'/.exec(policy ?? "")?.[1];
  expect(nonce).toBeTruthy();
  expect(await response!.headerValue("x-frame-options")).toBe("DENY");

  // The theme script runs before paint, so it has to be allowed to run at all.
  await expect(page.locator("html")).toHaveClass(/\b(light|dark)\b/);
});

test("limits repeated sign-in attempts from one address", async ({ page }) => {
  const attempt = () =>
    page.request.post("/api/auth/sign-in/email", {
      data: { email: newUserDetails().email, password: "not-the-password" },
    });

  // Better Auth allows three sign-ins per ten seconds from one address.
  for (let i = 0; i < 3; i++) {
    expect((await attempt()).status()).toBe(401);
  }
  expect((await attempt()).status()).toBe(429);
});
