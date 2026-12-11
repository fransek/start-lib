---
"@fransek/start": minor
"@fransek/create-start": minor
---

`manifest` in `defineConfig` is no longer required, and is deprecated: nothing in the package read it, so every app had to fill in colours that did nothing. Remove it from `start.config.ts`; the next release drops the field. An app that serves its own `site.webmanifest` keeps its colours in that route. New apps from `create-start` no longer have it.
