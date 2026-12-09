# Start app

A [TanStack Start](https://tanstack.com/start) app built on
[`@fransek/start`](https://github.com/fransek/start-lib/tree/main/packages/start).

## Getting started

1. Copy `.env.example` to `.env.local` and set `DATABASE_URL` to a Postgres
   database.
2. Create the tables:

   ```bash
   npm run db:generate
   npm run db:migrate
   ```

3. Start the dev server on http://localhost:3000:

   ```bash
   npm run dev
   ```

## Where things are

- `app.config.ts` — the app's name, locales and theme, and the `Register`
  that types the package against this app.
- `app.translations.ts` — the strings the package shows a user.
- `src/routes/$locale/` — pages. Every page lives under a locale.
- `src/server/app.ts` — the Hono API, served under `/api`. Mount a new
  controller here so the typed RPC client can see it.
- `src/db/schema.ts` — the Drizzle schema, including the Better Auth tables.
  Run `db:generate` and `db:migrate` after changing it.

## Scripts

| Script        | What it does                          |
| ------------- | ------------------------------------- |
| `dev`         | Vite dev server on port 3000          |
| `build`       | Production build                      |
| `preview`     | Serve the production build            |
| `typecheck`   | `tsc --noEmit`                        |
| `db:generate` | Generate a migration from the schema  |
| `db:migrate`  | Apply migrations                      |
| `db:studio`   | Browse the database in Drizzle Studio |
