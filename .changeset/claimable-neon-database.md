---
"@fransek/start": minor
"@fransek/create-start": minor
---

Create a claimable Neon database in development. When the dev server starts with `DATABASE_URL` unset and the app uses a database (a schema in `src/db/schema.ts`, or auth on), the `start()` plugin creates a database on [neon.new](https://neon.new), writes its URL to `.env.local` and logs the link to claim it within 72 hours. Turn it off with `start({ claimableDatabase: false })`; builds, test runs and CI never create one. The full template's README now starts from `npm run dev`.
