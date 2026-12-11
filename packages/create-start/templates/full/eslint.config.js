//  @ts-check

import { tanstackConfig } from "@tanstack/eslint-config";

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
