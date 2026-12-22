// Checks what the package puts in a browser bundle, and fails on code it has
// no use for there. The package is only as tree-shakable as its import graph,
// and one stray static import (posthog-js through `AppError`, once) puts a
// whole SDK on every page.
//
// 1. Builds one import at a time, as a consumer's Vite build would, and checks
//    what that import alone reaches.
//    An area that imports `@tanstack/react-start/server` (auth, request) only
//    resolves under TanStack Start's plugin, so its barrel is covered by part
//    2, through the example app's own imports.
// 2. Checks the example app's own client build, from its source maps, for any
//    server-only package. Run it after `vite build`.
import { start } from "@fransek/start/vite/plugin";
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const appRoot = fileURLToPath(new URL("..", import.meta.url));

interface Case {
  import: string;
  /** Packages and package files the bundle must not contain. */
  forbidden: string[];
}

// `createIsomorphicFn` keeps both branches until TanStack Start's compiler
// drops the server one from client builds, which a plain Vite build here does
// not run. Part 2 checks that they are gone from the real build.
const SERVER_BRANCH_ONLY = ["posthog-node", "@vercel/functions"];

const SERVER_ONLY = [
  ...SERVER_BRANCH_ONLY,
  "better-auth",
  "drizzle-orm",
  "pg",
  "resend",
  "react-email",
  "@react-email",
  "@upstash/redis",
];

const withoutServerBranches = (names: string[]) =>
  names.filter((name) => !SERVER_BRANCH_ONLY.includes(name));

const cases: Case[] = [
  {
    import: `import { track } from "@fransek/start/utils/promises"; console.log(track);`,
    forbidden: [
      ...SERVER_ONLY,
      "posthog-js",
      "zod",
      "hono",
      "react",
      "start/dist/error/",
    ],
  },
  {
    import: `import { AppError } from "@fransek/start/error/error"; console.log(AppError);`,
    forbidden: withoutServerBranches([
      ...SERVER_ONLY,
      "posthog-js",
      "@base-ui",
      "start/dist/auth/",
    ]),
  },
  {
    import: `import { useData } from "@fransek/start/api/loader-data"; console.log(useData);`,
    forbidden: withoutServerBranches([
      ...SERVER_ONLY,
      "posthog-js",
      "@base-ui",
      "start/dist/auth/",
    ]),
  },
  // The same imports through the area barrels, which must shake as well.
  {
    import: `import { AppError } from "@fransek/start/error"; console.log(AppError);`,
    forbidden: withoutServerBranches([
      ...SERVER_ONLY,
      "posthog-js",
      "@base-ui",
      "start/dist/auth/",
    ]),
  },
  {
    import: `import { useData } from "@fransek/start/api"; console.log(useData);`,
    forbidden: withoutServerBranches([
      ...SERVER_ONLY,
      "posthog-js",
      "@base-ui",
      "start/dist/auth/",
    ]),
  },
  {
    import: `import { getDistinctId } from "@fransek/start/analytics"; console.log(getDistinctId);`,
    forbidden: [...SERVER_ONLY, "posthog-js", "zod", "start/dist/error/"],
  },
  {
    import: `import { seo } from "@fransek/start/seo/seo"; console.log(seo);`,
    forbidden: [...SERVER_ONLY, "posthog-js", "zod", "start/dist/error/"],
  },
  // One form component, not every control in the barrel.
  {
    import: `import { FormInput } from "@fransek/start/form"; console.log(FormInput);`,
    forbidden: [
      ...SERVER_ONLY,
      "posthog-js",
      "zod",
      "start/dist/form/form-select",
      "@fransek/ui/dist/esm/components/select/",
      "@fransek/ui/dist/esm/components/combobox/",
    ],
  },
];

// Inside the app, so the entries resolve the package as its own code does.
const dir = path.join(appRoot, ".tree-shaking");
mkdirSync(dir, { recursive: true });
let failed = false;

try {
  for (const [index, testCase] of cases.entries()) {
    const entry = path.join(dir, `entry-${index}.ts`);
    writeFileSync(entry, testCase.import);

    const output = await build({
      configFile: false,
      logLevel: "silent",
      root: appRoot,
      plugins: [start()],
      build: {
        write: false,
        minify: false,
        rollupOptions: { input: entry, preserveEntrySignatures: "strict" },
      },
    });

    const results = Array.isArray(output) ? output : [output];
    const chunks = results.flatMap((result) =>
      "output" in result
        ? result.output.filter((chunk) => chunk.type === "chunk")
        : [],
    );
    // What a page loads up front: the entry and its static imports, not the
    // chunks behind a dynamic `import()`. Modules tree-shaken to nothing are
    // still listed, with nothing rendered.
    const loaded = new Set<string>();
    const visit = (fileName: string) => {
      if (loaded.has(fileName)) return;
      loaded.add(fileName);
      chunks
        .find((chunk) => chunk.fileName === fileName)
        ?.imports.forEach(visit);
    };
    chunks
      .filter((chunk) => chunk.isEntry)
      .forEach((chunk) => visit(chunk.fileName));
    const modules = chunks
      .filter((chunk) => loaded.has(chunk.fileName))
      .flatMap((chunk) =>
        Object.entries(chunk.modules)
          .filter(([, info]) => info.renderedLength > 0)
          .map(([id]) => id),
      );
    const reached = testCase.forbidden.filter((name) =>
      modules.some((id) =>
        name.includes("/dist/")
          ? id.includes(name)
          : id.includes(`/node_modules/${name}/`),
      ),
    );

    const label = testCase.import.split(";")[0];
    if (reached.length) {
      failed = true;
      console.error(`✗ ${label}\n  reaches: ${reached.join(", ")}`);
    } else {
      console.log(`✓ ${label} (${modules.length} modules)`);
    }
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}

const assets = path.join(appRoot, "dist/client/assets");
const maps = readdirSync(assets).filter((file) => file.endsWith(".js.map"));
if (!maps.length) {
  failed = true;
  console.error(
    "✗ example client build: no source maps; run `vite build` first",
  );
} else {
  const sources = maps.flatMap(
    (file) =>
      (
        JSON.parse(readFileSync(path.join(assets, file), "utf8")) as {
          sources: string[];
        }
      ).sources,
  );
  const reached = SERVER_ONLY.filter((name) =>
    sources.some((source) => source.includes(`/node_modules/${name}/`)),
  );
  if (reached.length) {
    failed = true;
    console.error(`✗ example client build\n  reaches: ${reached.join(", ")}`);
  } else {
    console.log(`✓ example client build (${sources.length} modules)`);
  }
}

process.exit(failed ? 1 : 0);
