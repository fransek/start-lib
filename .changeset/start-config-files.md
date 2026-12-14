---
"@fransek/start": minor
"@fransek/create-start": minor
---

Rename the application files the package reads from `app.*` to `start.*`, so it is clear they belong to `@fransek/start`: `app.config.ts` is now `start.config.ts`, `app.translations.ts` is `start.translations.ts`, and the components file is `src/start.components.tsx`. **Breaking:** the Vite plugin no longer reads `app.config.ts` or `app.translations.ts`; rename them, since an app with only the old names fails to find its config and falls back to the English translations. To upgrade, rename the files and any import of them (for example the `Register` augmentation's `import type config from "./app.config"`). Apps that pass the plugin's `config` or `translations` option are unaffected.
