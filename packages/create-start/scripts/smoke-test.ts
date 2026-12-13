// Starts a scaffolded app's dev server, opens its home page in Chromium and
// fails on anything the browser reports as an error: an uncaught exception, a
// console error, or a failed request. Building a template proves it compiles,
// not that it runs; a module that only breaks once the browser evaluates it
// (such as a CommonJS-only export) passes the build and leaves a dead page.
//
// Usage: node --experimental-strip-types smoke-test.ts <app directory> [port]
//
// CHROMIUM_PATH lets a machine with its own Chromium skip `playwright install`.
import { spawn } from "node:child_process";
import path from "node:path";
import { chromium } from "playwright";

const [appArg, portArg = "3200"] = process.argv.slice(2);
if (!appArg) {
  console.error("Usage: smoke-test.ts <app directory> [port]");
  process.exit(2);
}
const appDir = path.resolve(appArg);
const url = `http://localhost:${portArg}/`;

// Not `pnpm dev`: its script pins port 3000, and a second --port after it is
// not reliably the one Vite uses.
const server = spawn(
  "pnpm",
  ["exec", "vite", "dev", "--port", portArg, "--strictPort"],
  { cwd: appDir, stdio: ["ignore", "pipe", "pipe"], detached: true },
);
let serverLog = "";
server.stdout.on("data", (chunk) => (serverLog += chunk));
server.stderr.on("data", (chunk) => (serverLog += chunk));
const stopServer = () => {
  // The dev server runs under pnpm; killing the group takes Vite down too.
  if (server.pid) {
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch {}
  }
};

async function waitForServer(timeoutMs: number) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`The dev server exited with code ${server.exitCode}`);
    }
    try {
      await fetch(url);
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  throw new Error(`The dev server did not answer on ${url}`);
}

const errors: string[] = [];
let failed = false;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});

try {
  await waitForServer(60_000);
  // The first visit makes the dev server discover and optimize dependencies,
  // after which it reloads the page; what that visit reports is not trusted.
  // It gets a page of its own: navigating away from it would abort its
  // long-lived requests (the devtools' event stream), and report those.
  const warmup = await browser.newPage();
  await warmup.goto(url, { waitUntil: "networkidle" });
  await warmup.waitForTimeout(2000);
  await warmup.close();

  const page = await browser.newPage();
  page.on("pageerror", (error) => errors.push(`Uncaught: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`Console: ${message.text()}`);
  });
  page.on("requestfailed", (request) =>
    errors.push(
      `Request failed: ${request.url()} (${request.failure()?.errorText})`,
    ),
  );

  const response = await page.goto(url, { waitUntil: "networkidle" });
  const status = response?.status() ?? 0;
  if (status >= 400) errors.push(`The page answered ${status}`);
  // Hydration is what runs the client bundle; without it a page can render
  // on the server and still be dead in the browser.
  const hydrated = await page
    .waitForFunction(
      // React marks each element it hydrates with a `__reactFiber$…` key.
      () =>
        [...document.querySelectorAll("body *")].some((el) =>
          Object.keys(el).some((key) => key.startsWith("__reactFiber")),
        ),
      undefined,
      { timeout: 10_000 },
    )
    .then(() => true)
    .catch(() => false);
  if (!hydrated) errors.push("React never hydrated the page");

  if (errors.length > 0) {
    failed = true;
    console.error(`✗ ${appDir}`);
    for (const error of errors) console.error(`  ${error}`);
  } else {
    console.log(`✓ ${appDir} loads at ${page.url()} without errors`);
  }
} catch (error) {
  failed = true;
  console.error(`✗ ${appDir}\n  ${String(error)}`);
} finally {
  await browser.close();
  stopServer();
}

if (failed) {
  console.error(`\nDev server output:\n${serverLog}`);
  process.exit(1);
}
