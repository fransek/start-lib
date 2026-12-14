import type { Page } from "@playwright/test";
import { test as base, expect } from "@playwright/test";

export interface TestUser {
  id: string;
  name: string;
  email: string;
  password: string;
}

/**
 * A new account, unique to the calling test. Tests run in parallel against one
 * database that keeps every run's accounts, so nothing they assert on may be
 * shared: each makes its own users and data rather than relying on another
 * test's.
 */
export function newUserDetails(label = "user"): Omit<TestUser, "id"> {
  const suffix = crypto.randomUUID().slice(0, 8);
  return {
    name: `E2E ${label} ${suffix}`,
    email: `e2e-${label}-${suffix}@example.com`,
    password: "correct horse battery staple",
  };
}

/**
 * A made-up client address, for `x-forwarded-for`. Better Auth's rate limiter
 * counts per address, and against a local server every request would
 * otherwise share one bucket — sign-up allows three per ten seconds — so each
 * test, like each real visitor, arrives from its own. A context opened with
 * `browser.newContext` needs one of these as well.
 */
export function clientAddress() {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  return `10.${octet()}.${octet()}.${octet()}`;
}

/**
 * Signs up through the Better Auth endpoint rather than the form, and so
 * signs the page in: `page.request` shares the page's cookie jar. For tests
 * about something other than signing up — the form has its own spec.
 */
export async function signUp(page: Page, label?: string): Promise<TestUser> {
  const details = newUserDetails(label);
  const response = await page.request.post("/api/auth/sign-up/email", {
    data: details,
  });
  expect(response.ok(), await response.text()).toBe(true);
  const body = (await response.json()) as { user: { id: string } };
  return { ...details, id: body.user.id };
}

/**
 * Resolves once React has hydrated the document. A full page load fires `load`
 * before that, and until then a click does nothing and typing is overwritten.
 * React marks each hydrated DOM node with a `__reactFiber$` key, and the root
 * route renders `<body>`.
 */
export async function waitForHydration(page: Page) {
  await page.waitForFunction(() =>
    Object.keys(document.body).some((key) => key.startsWith("__reactFiber$")),
  );
}

export const test = base.extend<{ user: TestUser }>({
  // Playwright reads a fixture's dependencies from the destructuring pattern,
  // so the empty one cannot be replaced with an unused parameter.
  // eslint-disable-next-line no-empty-pattern
  extraHTTPHeaders: async ({}, use) => {
    await use({ "x-forwarded-for": clientAddress() });
  },
  // Every full page load in a test waits for hydration, so that no test can
  // forget to. Client-side navigations do not reload the document and need
  // no wait.
  page: async ({ page }, use) => {
    // A script the policy blocks is reported only to the console, and a page
    // missing its hydration script can still pass a test that never clicks.
    const violations: string[] = [];
    page.on("console", (message) => {
      if (message.text().includes("Content Security Policy")) {
        violations.push(message.text());
      }
    });
    const goto = page.goto.bind(page);
    const reload = page.reload.bind(page);
    page.goto = async (...args) => {
      const response = await goto(...args);
      await waitForHydration(page);
      return response;
    };
    page.reload = async (...args) => {
      const response = await reload(...args);
      await waitForHydration(page);
      return response;
    };
    await use(page);
    expect(violations).toEqual([]);
  },
  user: async ({ page }, use) => {
    await use(await signUp(page));
  },
});

export { expect };
