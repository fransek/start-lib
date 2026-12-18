---
name: start-features
description: >-
  Turn on an optional feature of @fransek/start in this app: a Postgres
  database (Drizzle), auth (Better Auth), PostHog analytics, email (Resend),
  Redis (Upstash) or more than one language. Covers what to install, which
  files to add or change, and the environment each needs. Use when asked to
  add a database, sign-in, analytics, email, caching or translations.
---

# Turning on optional features

The app only carries what it uses. Each feature below is off until it is
added, and its dependencies (optional peer dependencies of `@fransek/start`)
need not be installed until then. A feature left off is replaced by a
stand-in that imports nothing, so it never reaches a bundle.

| Feature   | Turned on by                           | Needs installed                                | Environment                           |
| --------- | -------------------------------------- | ---------------------------------------------- | ------------------------------------- |
| Database  | importing `@fransek/start/db`          | `drizzle-orm`, `pg`, `@vercel/functions`       | `DATABASE_URL`                        |
| Auth      | `start({ auth: true })`                | the database's, and `better-auth`              | `BETTER_AUTH_SECRET` in production    |
| Analytics | a PostHog key set at build             | `posthog-js`, `posthog-node`, `@posthog/react` | `POSTHOG_KEY`, `VITE_POSTHOG_KEY`     |
| Email     | importing `@fransek/start/email/send` | `resend`, `react-email`, `@react-email/render` | `RESEND_API_KEY`, `EMAIL_FROM`        |
| Redis     | importing `@fransek/start/redis`       | `@upstash/redis`                               | `UPSTASH_REDIS_REST_URL` and `_TOKEN` |
| i18n      | more than one locale in the config     |                                                |                                       |

First check what is already on: `vite.config.ts` (`start({ auth: true })`),
`start.config.ts` (`dbSchema` in `Register`, `locales`), `package.json`, and
`.env.example`. An app made from the full template has all of them.

Install with the app's own package manager (the lockfile says which). Add
every new variable to `.env.example` with a comment; the developer's values
go in `.env.local`, which is not committed. A blank variable counts as unset.

## Database

1. Install `drizzle-orm`, `pg` and `@vercel/functions`, and as dev
   dependencies `drizzle-kit`, `dotenv` and `@types/pg`.
2. Write the schema in `src/db/schema.ts` (the plugin's default path; pass
   `start({ dbSchema })` for another).
3. Add `drizzle.config.ts`:

   ```ts
   import { config } from "dotenv";
   import { defineConfig } from "drizzle-kit";

   config({ path: [".env.local", ".env"], quiet: true });

   if (!process.env.DATABASE_URL) {
     throw new Error(
       "DATABASE_URL is not set. Copy .env.example to .env.local.",
     );
   }

   export default defineConfig({
     out: "./drizzle",
     schema: "./src/db/schema.ts",
     dialect: "postgresql",
     dbCredentials: { url: process.env.DATABASE_URL },
   });
   ```

4. Register the schema's type in `start.config.ts`, beside the others:
   `dbSchema: typeof import("./src/db/schema");`.
5. Add scripts: `"db:generate": "drizzle-kit generate"`,
   `"db:migrate": "drizzle-kit migrate"`, `"db:studio": "drizzle-kit studio"`.
6. Set `DATABASE_URL` in `.env.local` and `.env.example`.

Query only from a module's repository, through `db` and `runQuery` from
`@fransek/start/db` (see `start-module`). The area is server-only. After
changing the schema, run `db:generate` and `db:migrate`, and commit the
migration under `drizzle/`.

## Auth

Better Auth, storing its users in the database above, which it needs first.

1. Install `better-auth`.
2. Add Better Auth's tables (`user`, `session`, `account`, `verification`)
   to `src/db/schema.ts`; `npx auth generate` writes them. Then
   `db:generate` and `db:migrate`.
3. Turn it on in `vite.config.ts`: `start({ auth: true })`.
4. In `src/server/app.ts`, mount Better Auth's endpoints and the session
   route, before the app's own controllers:

   ```ts
   import { auth } from "@fransek/start/auth/instance";
   import { sessionController } from "@fransek/start/auth/session-controller";

   const routes = app
     .onError(errorHandler)
     .notFound(notFoundHandler)
     .use(csrf())
     .on(["GET", "POST"], "/auth/*", (c) => auth.handler(c.req.raw))
     .route("/session", sessionController)
     .route("/greeting", greetingController);
   ```

5. Put the session in router context, so `useSession` and the route guards
   work on any page: in `src/routes/__root.tsx`, import `createRootRoute` (or
   `createRootRouteWithContext`) from `@fransek/start/auth` instead of
   `@tanstack/react-router`. The options stay the same.
6. Set `BETTER_AUTH_SECRET` (32 characters or more, such as
   `openssl rand -base64 32`) for production; development uses a built-in
   one. `BETTER_AUTH_URL` is optional.

Then:

- On the server, `getUser` (signed-out is `null`) and `requireUser`
  (signed-out is an `AUTH` error) from `@fransek/start/auth/session`. A
  service resolves the actor this way, never from the payload.
  `getAuthSession` there adds the Better Auth session itself.
- In a component, `useSession()` from `@fransek/start/auth`.
- Sign in and out with `authClient` from `@fransek/start/auth`, wrapped in
  `processAuthRequest(...)` to get a `Result`, then call the function from
  `useReloadSession()` so the router picks up the new session. The full
  template's `src/modules/auth/auth.tsx` is a working example.
- To add a Better Auth plugin (admin, organization, …), export
  `auth = createAuth({ plugins })` (`@fransek/start/auth/create`) from
  `src/start.auth.ts` and `authClient = createAuthClient({ plugins })`
  (`@fransek/start/auth/create-client`) from `src/start.auth-client.ts`,
  register both as `auth` and `authClient` in `Register`, and add the
  plugin's tables and fields to `src/db/schema.ts`.
- A page that needs a session redirects in `beforeLoad` when
  `await getSession()` is `null`.

Auth sends its emails (verification, password reset) through Email below,
and keeps its rate limits in Redis when that is configured.

## Analytics

PostHog: every unexpected `AppError` reports itself, and each API request is
recorded.

1. Install `posthog-js`, `posthog-node` and `@posthog/react`.
2. Add `analyticsMiddleware` from `@fransek/start/analytics/middleware` to
   `src/server/app.ts`, right after `.notFound(...)`:
   `.use(analyticsMiddleware)`.
3. Wrap the root document's body content in `PostHogProvider` from
   `@fransek/start/analytics`, in `src/routes/__root.tsx`.
4. Set `VITE_POSTHOG_KEY` (and optionally `VITE_POSTHOG_HOST`) where the app
   is built and runs; the server falls back to them, so set `POSTHOG_KEY` and
   `POSTHOG_HOST` only for a different project.

Setting a key at build is what turns it on: a build without one leaves
PostHog out of the bundle entirely. `start({ analytics: true | false })`
overrides that either way.

To hold browser analytics until a visitor consents (a cookie banner), set
`analytics: { requireConsent: true }` in `start.config.ts`, show the app's own
prompt, and pass the answer to `setAnalyticsConsent(granted)` from
`@fransek/start/analytics`. Until then PostHog captures and stores nothing; a
refusal keeps it cookieless, which needs cookieless mode turned on in the
PostHog project's settings. Server-side `api_request` and error events carry
no cookie for such a visitor and are recorded anonymously.

## Email

1. Install `resend`, `react-email` and `@react-email/render`.
2. Send from server code with `sendEmail({ to, subject, react })` from
   `@fransek/start/email/send`; it returns a `Result`. The body is a React
   Email element; `LinkEmail` from `@fransek/start/email` is the layout the
   auth emails use.
3. Set `RESEND_API_KEY` and `EMAIL_FROM` (a sender on a domain verified with
   Resend), both or neither.

Without them, email is written to the dev server's console outside
production and not sent at all in production. `canSendEmail` and
`isEmailDelivered` from the same file say which, for a feature whose only
path is an email.

## Redis

1. Install `@upstash/redis`.
2. Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (or the
   `KV_REST_API_*` pair the Vercel Marketplace sets).
3. Use `redis` from `@fransek/start/redis` in server code. It is `undefined`
   when not configured, so check it rather than assume it.

With auth on, Better Auth keeps its rate limits there once it is configured.

## More languages

1. List the locales in `start.config.ts`, with the default:

   ```ts
   locales: {
     en: { label: "English", ogLocale: "en_US" },
     sv: { label: "Svenska", ogLocale: "sv_SE" },
   },
   defaultLocale: "en",
   ```

   `name` may stay one string, or take one per locale (`{ en: ..., sv: ... }`).

2. Move every page under `src/routes/$locale/`, with a
   `src/routes/$locale/route.tsx` that throws `notFound()` when
   `!isLocale(params.locale)` (`isLocale` from `@fransek/start/i18n/config`).
3. Add `localeMiddleware` from `@fransek/start/i18n/middleware` to
   `src/start.ts`:

   ```ts
   import { localeMiddleware } from "@fransek/start/i18n/middleware";
   import { createStart } from "@tanstack/react-start";

   export const startInstance = createStart(() => ({
     requestMiddleware: [localeMiddleware],
   }));
   ```

   and `rewrite: localeRewrite` (from `@fransek/start/i18n`) to
   `createRouter` in `src/router.tsx`.

4. Translate the package's own strings in `start.translations.ts`:

   ```ts
   import type { Translations } from "@fransek/start/app";
   import { englishTranslations } from "@fransek/start/app";

   export const translations = {
     en: englishTranslations,
     sv: { shell: { ... }, errors: { ... }, emails: { ... } },
   } satisfies Translations;
   ```

5. Every module's `lib/translations.ts`, and every page's `seo` title and
   description, now needs each locale; the type checker lists what is
   missing.

The default locale has no URL prefix; the others are served under `/sv/...`.
Links to a page pass the locale param: `<Link to="/$locale/notes"
params={{ locale }}>`, with `locale` from `useLocale()`.

## After turning one on

Run `typecheck` and `build`, start `dev`, and check the feature end to end.
An invalid or missing variable fails at boot with every problem listed.
