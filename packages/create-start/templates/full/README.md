# Start app

A [TanStack Start](https://tanstack.com/start) app built on
[`@fransek/start`](https://github.com/fransek/start-lib/tree/main/packages/start),
with every feature it offers turned on: a Postgres database, auth, analytics,
email, Redis and a URL per locale.

## Getting started

1. Copy `.env.example` to `.env.local` and set `DATABASE_URL` to a Postgres
   database. The rest is optional; `.env.example` says what each does.
2. Create the tables:

   ```bash
   npm run db:generate
   npm run db:migrate
   ```

3. Start the dev server on http://localhost:3000:

   ```bash
   npm run dev
   ```

Then create an account from the home page's "Sign in" link. Without Resend
set up, emails such as a password reset are written to the dev server's
console.

## Where things are

- `app.config.ts` — the app's name, locales and theme, and the `Register`
  that types the package against this app.
- `app.translations.ts` — the strings the package shows a user, per locale.
- `src/routes/$locale/` — pages. Every page lives under a locale.
- `src/routes/$locale/sign-in.tsx` — sign in and sign up, with email and
  password.
- `src/server/app.ts` — the Hono API, served under `/api`, with Better Auth's
  endpoints mounted. Mount a new controller here so the typed RPC client can
  see it.
- `src/db/schema.ts` — the Drizzle schema, starting with Better Auth's tables.
- `vite.config.ts` — the package's Vite plugin, where auth is turned on.

## Scripts

| Script        | What it does                                |
| ------------- | ------------------------------------------- |
| `dev`         | Vite dev server on port 3000                |
| `build`       | Production build                            |
| `preview`     | Serve the production build                  |
| `typecheck`   | `tsc --noEmit`                              |
| `db:generate` | Write a migration for changes to the schema |
| `db:migrate`  | Apply the migrations to `DATABASE_URL`      |
| `db:studio`   | Browse the database in Drizzle Studio       |

## The features

- **Database.** Query through `db` and `runQuery` from `@fransek/start/db`.
  After changing `src/db/schema.ts`, run `db:generate` and `db:migrate`.
- **Auth.** `getUser` and `requireUser` from `@fransek/start/auth/session`
  tell the server who is signed in, and `useSession` from
  `@fransek/start/auth` tells a component. Set `BETTER_AUTH_SECRET` for
  production.
- **Analytics.** On in a build that has `POSTHOG_KEY` or `VITE_POSTHOG_KEY`
  set; without one, PostHog is left out of the build. Every unexpected
  `AppError` then reports itself, and each API request is recorded.
- **Email.** Auth's emails go through Resend once `RESEND_API_KEY` and
  `EMAIL_FROM` are set. Send your own with `@fransek/start/email`.
- **Redis.** Once Upstash is set up, auth keeps its rate limits there. Use it
  yourself through `@fransek/start/redis`.
- **More languages.** Add a locale to `locales` in `app.config.ts` and its
  strings to `app.translations.ts`, starting from a copy of
  `englishTranslations`. Pages are already served under a prefix per locale.
