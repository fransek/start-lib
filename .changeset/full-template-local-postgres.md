---
"@fransek/create-start": minor
---

The full template runs without a cloud database: `pnpm dev:local` starts Postgres in Docker, migrates it and serves the app on port 3100 with no cloud services, and `pnpm db:local:down` stops it and discards the data. `pnpm test:e2e` now runs against a database of its own in the same container, emptied and migrated on every run, on ports 3200 and 3201 so it can run beside `dev:local`; set `E2E_DATABASE_URL` to use your own database instead, as the template's CI does.
