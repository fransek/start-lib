---
"@fransek/create-start": minor
---

Scaffolded apps get a `start-architecture` agent skill, describing the module layers and which part of `src` may import which, and both templates enforce those rules with `eslint-plugin-boundaries`: `pnpm lint` now fails when a module imports another module, or a page reaches into `src/db`. `npx skills add fransek/start-lib` installs the skill too.
