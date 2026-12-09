// Loads every area barrel of the package in a real browser, through the dev
// server, and fails on any that throws. The dev server does not tree-shake, so
// a server-only file in a barrel runs in the browser as soon as anything
// imports that barrel, and crashes the page. `SERVER_ONLY` in the package's
// scripts/barrels.mjs is the list that keeps them out.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";

const appRoot = fileURLToPath(new URL("..", import.meta.url));
const packageSrc = fileURLToPath(
  new URL("../../../packages/start/src", import.meta.url),
);
const areas = readdirSync(packageSrc, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  // The Vite plugin is for `vite.config.ts`, and a server-only area (`db`) is
  // marked as such by its barrel; neither is meant for the browser.
  .filter(
    (area) =>
      area !== "vite" &&
      !readFileSync(path.join(packageSrc, area, "index.ts"), "utf8").includes(
        "// Server-only area:",
      ),
  );

process.env.DATABASE_URL ??=
  "postgres://example:example@localhost:5432/example";

const server = await createServer({
  root: appRoot,
  logLevel: "error",
  server: { port: 3123, strictPort: true },
});
await server.listen();
// CHROMIUM_PATH lets a machine with its own Chromium skip `playwright install`.
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
let failed = false;

try {
  const page = await browser.newPage();
  await page.goto("http://localhost:3123/", { waitUntil: "networkidle" });

  const load = (specifier: string) =>
    page.evaluate(async (id) => {
      try {
        // `/@id/` is how the dev server serves a bare specifier.
        await import(/* @vite-ignore */ `/@id/${id}`);
        return null;
      } catch (e) {
        return String(e).split("\n")[0];
      }
    }, specifier);

  // The first pass discovers dependencies the dev server has not optimized
  // yet, and it reloads the page once it has. Its results are not trusted.
  for (const area of areas) {
    await load(`@fransek/start/${area}`).catch(() => undefined);
  }
  await page.waitForTimeout(2000);
  await page.goto("http://localhost:3123/", { waitUntil: "networkidle" });

  for (const area of areas) {
    const specifier = `@fransek/start/${area}`;
    const error = await load(specifier);
    if (error) {
      failed = true;
      console.error(`✗ ${specifier}\n  ${error}`);
    } else {
      console.log(`✓ ${specifier}`);
    }
  }
} finally {
  await browser.close();
  await server.close();
}

if (failed) {
  console.error(
    "\nA server-only file is in a barrel: add it to SERVER_ONLY in packages/start/scripts/barrels.mjs.",
  );
}
process.exit(failed ? 1 : 0);
