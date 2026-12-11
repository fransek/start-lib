import { fileURLToPath } from "node:url";
import { run } from "./cli";

declare const __VERSION__: string;

process.exitCode = await run({
  argv: process.argv.slice(2),
  cwd: process.cwd(),
  templatesDir: fileURLToPath(new URL("../templates", import.meta.url)),
  version: __VERSION__,
  interactive: Boolean(process.stdin.isTTY && process.stdout.isTTY),
});
