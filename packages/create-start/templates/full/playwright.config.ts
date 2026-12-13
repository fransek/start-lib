import { defineConfig, devices } from "@playwright/test";
import { config } from "dotenv";

// The server reads `DATABASE_URL` from its environment, and only the dev
// server loads `.env` files into it.
config({ path: [".env.local", ".env"], quiet: true });

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is not set. Set it in .env.local, to a database with the migrations applied.",
  );
}

const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;

// A password reset needs email, which a production server without Resend
// cannot send, so its spec runs against the same build in development mode,
// where email goes to the console instead.
const EMAIL_PORT = 3101;
const EMAIL_URL = `http://localhost:${EMAIL_PORT}`;
const EMAIL_SPEC = /password-reset\.spec\.ts/;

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
  // server serves it.
  webServer: [
    {
      // The production build rather than `vite dev`: it is what ships, and the
      // dev server compiles each route on its first request, which would land
      // on whichever test happens to reach it first.
      command: `vite build && vite preview --port ${PORT} --strictPort`,
      url: BASE_URL,
      timeout: 180_000,
      reuseExistingServer: !process.env.CI,
      // A production build insists on a secret, which nothing here needs to
      // keep: the sessions it signs last as long as the run.
      env: {
        BETTER_AUTH_URL: BASE_URL,
        BETTER_AUTH_SECRET: "e2e-only-secret-that-signs-nothing-real",
      },
    },
    {
      // Another preview of the same build, which Vite refuses without
      // `--bypass-lock`.
      command: `vite preview --port ${EMAIL_PORT} --strictPort --bypass-lock`,
      url: EMAIL_URL,
      timeout: 60_000,
      reuseExistingServer: !process.env.CI,
      env: { NODE_ENV: "development", BETTER_AUTH_URL: EMAIL_URL },
    },
  ],
});
