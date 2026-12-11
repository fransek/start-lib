---
"@fransek/start": minor
"@fransek/create-start": minor
---

Make auth, the database, analytics and i18n optional.

- Auth is turned on through the Vite plugin, `start({ auth: true })`, and is off by default. Analytics is on when `POSTHOG_KEY` or `VITE_POSTHOG_KEY` is set where the app is built, and `start({ analytics })` overrides that. A feature left off is replaced by a stand-in that imports nothing, so `better-auth`, `posthog-js`, `posthog-node` and `@posthog/react` need not be installed and never reach a bundle. Without auth every request is a signed-out visitor's; without analytics `AppError` is logged but not reported, and the content security policy leaves PostHog out. **Breaking:** an application that uses auth has to turn it on, and one that uses analytics needs its PostHog key set at build time.
- `DATABASE_URL` is only required with auth on, or when `@fransek/start/db` is imported; `BETTER_AUTH_SECRET` only in production with auth on. `better-auth`, `drizzle-orm` and `@vercel/functions` are now optional peer dependencies.
- In `defineConfig`, `locales` (default: `en` alone), `defaultLocale` (default: the first locale), `nonLocalizedPrefixes` (default: `["/api"]`) and `sitemapPaths` (default: `["/"]`) are optional, and `name` may be one string for every locale.
- `start.translations.ts` and `src/db/schema.ts` are optional: without them the package's own strings are English (exported as `englishTranslations` from `@fransek/start/app`), and the schema is empty.
- `REQUEST_ID_HEADER` and `ERROR_ID_HEADER` moved to `@fransek/start/api/headers`; `analytics/middleware` still re-exports them.
- `@fransek/create-start` scaffolds an app with none of these: no database, auth, analytics or locale routing, and no environment variables to set. Its README says how to add each one.
