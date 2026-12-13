---
"@fransek/create-start": minor
---

Both templates ship `docs/ARCHITECTURE.md`, describing the module layers and which part of `src` may import which, and enforce those rules with `eslint-plugin-boundaries`: `pnpm lint` now fails when a module imports another module, or a page reaches into `src/db`.
