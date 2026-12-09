# Start app

A [TanStack Start](https://tanstack.com/start) app built on
[`@fransek/start`](https://github.com/fransek/start-lib/tree/main/packages/start).

## Getting started

Start the dev server on http://localhost:3000:

```bash
npm run dev
```

It needs no database and no environment variables: everything optional is
left out until you add it, below.

## Where things are

- `app.config.ts` — the app's name and theme, and the `Register` that types
  the package against this app.
- `src/routes/` — pages.
- `src/server/app.ts` — the Hono API, served under `/api`. Mount a new
  controller here so the typed RPC client can see it.
- `vite.config.ts` — the package's Vite plugin, where the optional features
  are turned on.

## Scripts

| Script      | What it does                 |
| ----------- | ---------------------------- |
| `dev`       | Vite dev server on port 3000 |
| `build`     | Production build             |
| `preview`   | Serve the production build   |
| `typecheck` | `tsc --noEmit`               |

## Adding features

Each feature's dependencies are only needed once it is added.

### A database

1. Install `drizzle-orm`, `pg` and `@vercel/functions`, and `drizzle-kit`,
   `dotenv` and `@types/pg` as dev dependencies.
2. Write the schema in `src/db/schema.ts`, add a `drizzle.config.ts` that
   points at it, and register its type in `app.config.ts`:
   `dbSchema: typeof import("./src/db/schema");`.
3. Set `DATABASE_URL` in `.env.local`, and query through `db` and `runQuery`
   from `@fransek/start/db`.

### Auth

Better Auth, which stores its users in the database above.

1. Install `better-auth`, and add its tables to the schema (`npx auth
   generate`).
2. Turn it on: `start({ auth: true })` in `vite.config.ts`. `getUser` and
   `requireUser` from `@fransek/start/auth/session` then see who is signed in.
3. Mount Better Auth in `src/server/app.ts`:
   `.on(["GET", "POST"], "/auth/*", (c) => auth.handler(c.req.raw))`, with
   `auth` from `@fransek/start/auth/auth`.
4. Set `BETTER_AUTH_SECRET` (32 characters or more) for production. Email
   (Resend) and Redis (Upstash) are optional; see `@fransek/start`'s README.

### Analytics

PostHog: every unexpected `AppError` reports itself, and each API request is
recorded.

1. Install `posthog-js`, `posthog-node` and `@posthog/react`.
2. Turn it on: `start({ analytics: true })` in `vite.config.ts`.
3. Add `analyticsMiddleware` from `@fransek/start/analytics/middleware` to
   `src/server/app.ts`, and wrap the root document in `PostHogProvider` from
   `@fransek/start/analytics`.
4. Set `POSTHOG_KEY` and `VITE_POSTHOG_KEY`. Without them nothing is sent.

### More languages

1. List them in `app.config.ts`: `locales`, `defaultLocale`, and `name` per
   locale if it differs.
2. Move the pages under `src/routes/$locale/`, and add `localeMiddleware`
   (`src/start.ts`) and `localeRewrite` (`src/router.tsx`) from
   `@fransek/start/i18n`, so each page gets a URL per locale.
3. Translate the strings the package shows a user in `app.translations.ts`,
   starting from `englishTranslations` in `@fransek/start/app`.
