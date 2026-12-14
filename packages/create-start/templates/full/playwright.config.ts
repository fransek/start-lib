import { defineConfig, devices } from "@playwright/test";

const databaseUrl = process.env.E2E_DATABASE_URL;
if (!databaseUrl) {
  throw new Error(
    "E2E_DATABASE_URL is not set. Run the suite with `pnpm test:e2e`, which starts the database and sets it.",
  );
}

// Not 3100, so the suite runs beside `pnpm dev:local`. The dev server cannot
// stand in for these: in development email goes to the console, which turns
// on email verification, and most specs expect a server without email.
const PORT = 3200;
const BASE_URL = `http://localhost:${PORT}`;

// A password reset and email verification need email, which a production
// server without Resend cannot send, so their specs run against the same build
// in development mode, where email goes to the console instead.
const EMAIL_PORT = 3201;
const EMAIL_URL = `http://localhost:${EMAIL_PORT}`;
const EMAIL_SPEC = /(password-reset|verify-email)\.spec\.ts/;

const env = { DATABASE_URL: databaseUrl };

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      testIgnore: EMAIL_SPEC,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "console-email",
      testMatch: EMAIL_SPEC,
      use: { ...devices["Desktop Chrome"], baseURL: EMAIL_URL },
    },
  ],
  // Started one after the other, so the build is done before the second
  // server serves it. `local-env.sh` keeps `.env.local` from pointing the app
  // at cloud services, and gives the build the secret production insists on.
  webServer: [
    {
      // The production build rather than `vite dev`: it is what ships, and the
      // dev server compiles each route on its first request, which would land
      // on whichever test happens to reach it first.
      command: `. scripts/local-env.sh && export PORT=${PORT} BETTER_AUTH_URL=${BASE_URL} && vite build && vite preview --port ${PORT} --strictPort`,
      url: BASE_URL,
      timeout: 180_000,
      reuseExistingServer: !process.env.CI,
      env,
    },
    {
      // Another preview of the same build, which Vite refuses without
      // `--bypass-lock`.
      command: `. scripts/local-env.sh && PORT=${EMAIL_PORT} BETTER_AUTH_URL=${EMAIL_URL} NODE_ENV=development vite preview --port ${EMAIL_PORT} --strictPort --bypass-lock`,
      url: EMAIL_URL,
      timeout: 60_000,
      reuseExistingServer: !process.env.CI,
      env,
    },
  ],
});
