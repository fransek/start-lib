---
"@fransek/create-start": patch
---

The full template ships its initial migration in `drizzle/`, so a new app runs only `pnpm db:migrate` on a fresh database, and every app starts from the same first migration.
