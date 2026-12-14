---
"@fransek/create-start": minor
---

Scaffolded apps now look finished and show the module architecture from the start. Both templates are styled with Tailwind and the `@fransek/ui` theme (`src/styles.css`), with a header carrying the app's name and a light, dark and system theme switch. Their pages are built from modules under `src/modules/`: the minimal template's home page is a `greeting` module (view, strings, API client, controller, service and tests) beside a `getting-started` module, and the full template's is a `todos` module with every layer down to a Postgres repository, plus an `auth` module for signing in and up, and the header showing who is signed in. The full template's schema gains a `todos` table, which its initial migration creates, so run `pnpm db:migrate` after scaffolding.
