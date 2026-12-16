//  @ts-check

import { tanstackConfig } from "@tanstack/eslint-config";
import boundaries from "eslint-plugin-boundaries";

export default [
  ...tanstackConfig,
  {
    rules: {
      "import/no-cycle": "off",
      "import/order": "off",
      "sort-imports": "off",
      "@typescript-eslint/array-type": "off",
      "@typescript-eslint/require-await": "off",
      "pnpm/json-enforce-catalog": "off",
    },
  },
  {
    // The dependency rules of the start-architecture skill, enforced. Each element is matched
    // against the full path from the project root, and the first descriptor to
    // match wins, so `src` last catches the entry files the others leave over.
    // An element with no directory yet (`src/shared`, `src/components`) is
    // still listed, so the rules hold from its first file.
    files: ["src/**/*.{ts,tsx}"],
    plugins: { boundaries },
    settings: {
      // Load-bearing: boundaries classifies a dependency by the file it
      // resolves to, and an import it cannot resolve is skipped rather than
      // reported. Without this resolver, the policies below would silently
      // pass for any import it fails on.
      "import/resolver": {
        typescript: { project: "./tsconfig.json" },
      },
      "boundaries/elements": [
        { type: "auth", pattern: "src/auth", partialMatch: false },
        { type: "shared", pattern: "src/shared/*", partialMatch: false },
        {
          type: "components",
          pattern: "src/components/*",
          partialMatch: false,
        },
        { type: "module", pattern: "src/modules/*", partialMatch: false },
        { type: "server", pattern: "src/server", partialMatch: false },
        { type: "route", pattern: "src/routes", partialMatch: false },
        { type: "db", pattern: "src/db", partialMatch: false },
        { type: "entry", pattern: "src", partialMatch: false },
      ],
      "boundaries/elements-single-match": true,
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          message:
            "{{from.type}} may not import {{to.type}} (see the start-architecture skill)",
          // `db` has no policy, so it may import nothing of the app's: it
          // sits at the bottom, and everything above is typed against it.
          policies: [
            {
              from: { element: { type: "auth" } },
              allow: { to: { element: { type: "db" } } },
            },
            {
              from: { element: { type: "shared" } },
              allow: {
                to: { element: { types: { anyOf: ["shared", "db"] } } },
              },
            },
            {
              from: { element: { type: "components" } },
              allow: {
                to: {
                  element: { types: { anyOf: ["shared", "components"] } },
                },
              },
            },
            {
              // `module` is absent, so one module may not import another. A
              // module's own files are internal to its element and unchecked.
              from: { element: { type: "module" } },
              allow: {
                to: {
                  element: {
                    types: { anyOf: ["shared", "components", "db", "auth"] },
                  },
                },
              },
            },
            {
              // No `components`: a JSON API has no UI. No `route`: the catch-all
              // at `src/routes/api/$.ts` imports the app to serve it, so the
              // reverse would be a cycle. No `db`: a table reached from here
              // skips the repository that owns it.
              from: { element: { type: "server" } },
              allow: {
                to: {
                  element: { types: { anyOf: ["shared", "module", "auth"] } },
                },
              },
            },
            {
              // Everything but `db`: pages compose modules, and a table reached
              // from here skips the repository that owns it.
              from: { element: { types: { anyOf: ["route", "entry"] } } },
              allow: {
                to: {
                  element: {
                    types: {
                      anyOf: [
                        "shared",
                        "components",
                        "module",
                        "server",
                        "route",
                        "entry",
                      ],
                    },
                  },
                },
              },
            },
          ],
        },
      ],
    },
  },
  {
    // Inside its `declare module` block, an imported `AppType` would resolve
    // to the package's own `AppType`, which is read from this very `Register`.
    files: ["start.config.ts"],
    rules: {
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", disallowTypeAnnotations: false },
      ],
    },
  },
  {
    // Flat config does not read .gitignore, so without this `eslint` parses
    // build output and fails on parserOptions.project.
    ignores: [
      ".output/**",
      ".tanstack/**",
      ".nitro/**",
      "dist/**",
      "src/routeTree.gen.ts",
      "*.config.js",
    ],
  },
];
