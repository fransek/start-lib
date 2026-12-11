---
"@fransek/start": minor
"@fransek/create-start": minor
---

Rename the application files the package reads from `app.*` to `start.*`, so it is clear they belong to `@fransek/start`: `app.config.ts` is now `start.config.ts`, `app.translations.ts` is `start.translations.ts`, and the components file is `src/start.components.tsx`. **Deprecated:** for this release the Vite plugin still reads `app.config.ts` and `app.translations.ts` when the new name is missing, and warns once for each; the next release reads only `start.*`. To upgrade, rename the files and any import of them (for example the `Register` augmentation's `import type config from "./app.config"`). Apps that pass the plugin's `config` or `translations` option are unaffected.
