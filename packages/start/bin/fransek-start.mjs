#!/usr/bin/env node
// The package's command line. Plain JavaScript outside `src`, so it is neither
// a module entry nor in a barrel, and runs without a build step of its own.
import { register } from "node:module";
import process from "node:process";

const PACKAGE = "@fransek/start";

const commands = {
  "check-env": checkEnv,
};

const command = process.argv[2];
if (!Object.hasOwn(commands, command)) {
  console.error(
    [
      `Usage: fransek-start <command>`,
      "",
      "Commands:",
      "  check-env  Validate the server environment under production rules",
    ].join("\n"),
  );
  process.exit(command ? 1 : 0);
}
await commands[command]();

/**
 * Validates the server environment with the parser the built server starts
 * with, so a missing or malformed variable fails a deploy instead of every
 * request once it is live. Which variables are required depends on the
 * features the app's Vite config turns on, so the config is resolved first.
 */
async function checkEnv() {
  // A Vercel preview runs as production, and that is where the stricter rules
  // apply; the build environment does not necessarily say so. Set before Vite
  // resolves the config, so `.env.production` files are what it reads.
  process.env.NODE_ENV = "production";

  const { resolveConfig } = await import("vite");
  const config = await resolveConfig(
    { mode: "production", logLevel: "silent" },
    "build",
    "production",
  );
  const plugin = config.plugins.find((p) => p.name === PACKAGE);
  if (!plugin?.api?.features) {
    console.error(
      `${PACKAGE}: the Vite config has no start() plugin, so there is nothing to check against.`,
    );
    process.exit(1);
  }
  const features = plugin.api.features();

  // `env/server` reads the features from a virtual module that only the Vite
  // plugin resolves; outside Vite it is answered here instead.
  register(new URL("./virtual-modules.mjs", import.meta.url), {
    data: { features },
  });

  try {
    await import("../dist/env/server.js");
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    // On a preview this is seldom a setting anyone forgot, so the message
    // above would send the reader the wrong way.
    if (process.env.VERCEL_ENV === "preview" && !process.env.DATABASE_URL) {
      console.error(
        [
          "",
          "Without DATABASE_URL on a Vercel preview, the Neon integration most",
          "likely could not create a database branch for it: a Neon project",
          "holds 10 branches on the free plan, and archived ones count.",
        ].join("\n"),
      );
    }
    process.exit(1);
  }
  console.log("Environment variables are valid.");
}
