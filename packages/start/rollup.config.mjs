import typescript from "@rollup/plugin-typescript";
import { globSync } from "node:fs";
import path from "node:path";

// Every source file is an entry, so each one is importable on its own
// (`@fransek/start/error/error`) and a consumer's bundler only pulls in the
// files it reaches. A barrel per area would make tree-shaking depend on the
// consumer's bundler seeing through re-exports and `sideEffects`.
const input = Object.fromEntries(
  globSync("src/**/*.{ts,tsx}", {
    exclude: (file) => /\.(test|spec)\.tsx?$|(^|\/)testing\.tsx?$/.test(file),
  }).map((file) => [
    file.slice("src/".length).replace(/\.tsx?$/, ""),
    file,
  ]),
);

// Source imports are extensionless (`../error/error`), and TypeScript copies
// them verbatim into the emitted declarations. Node16/NodeNext consumers can't
// resolve those from an ESM `.d.ts`, so every re-export silently turns into
// `any`. Rewriting the specifiers here keeps the source clean while still
// shipping declarations that resolve under every moduleResolution mode.
/** @returns {import('rollup').Plugin} */
const addDeclarationExtensions = () => ({
  name: "add-declaration-extensions",
  generateBundle(_options, bundle) {
    const declarations = new Set(
      Object.keys(bundle).filter((f) => f.endsWith(".d.ts")),
    );
    const resolve = (fromFile, spec) => {
      const base = new URL(spec, `file:///${fromFile}`).pathname.slice(1);
      if (declarations.has(`${base}.d.ts`)) return `${spec}.js`;
      if (declarations.has(`${base}/index.d.ts`)) return `${spec}/index.js`;
      return null;
    };
    for (const fileName of declarations) {
      const file = bundle[fileName];
      file.source = file.source.replace(
        /((?:from|import)\s*\(?\s*)"(\.[^"]*)"/g,
        (match, prefix, spec) => {
          if (/\.(js|css|json)$/.test(spec)) return match;
          const rewritten = resolve(fileName, spec);
          if (!rewritten) {
            this.warn(`Could not resolve "${spec}" in ${fileName}`);
            return match;
          }
          return `${prefix}"${rewritten}"`;
        },
      );
    }
  },
});

/** @type {import('rollup').RollupOptions} */
export default {
  input,
  // Dependencies are the consumer's to install and dedupe; only this
  // package's own files are emitted.
  external: (id) => !id.startsWith(".") && !path.isAbsolute(id),
  output: {
    dir: "dist",
    format: "esm",
    sourcemap: true,
    preserveModules: true,
    preserveModulesRoot: "src",
  },
  plugins: [
    typescript({
      compilerOptions: {
        declarationDir: "dist",
        rootDir: "src",
        emitDeclarationOnly: true,
        noEmit: false,
      },
      exclude: ["**/*.test.ts", "**/*.test.tsx", "**/testing.ts"],
    }),
    // Must come after the typescript plugin, which emits the declarations.
    addDeclarationExtensions(),
  ],
};
