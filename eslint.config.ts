import { tanstackConfig } from "@tanstack/eslint-config";
import type { Linter } from "eslint";

// The template's own configuration, which the ported code is written against.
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
    ignores: [
      "**/dist/",
      "examples/*/.output/",
      "examples/*/.tanstack/",
      "examples/*/src/routeTree.gen.ts",
      "coverage/",
      "*.config.*",
      "packages/*/*.config.*",
      "examples/*/*.config.*",
      "packages/*/template/*.config.*",
      "packages/*/template/.output/",
      "packages/*/template/.tanstack/",
      "packages/*/template/src/routeTree.gen.ts",
      "playground/",
    ],
  },
] satisfies Linter.Config[];
