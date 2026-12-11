# @fransek/start

## 0.3.0

### Minor Changes

- [#16](https://github.com/fransek/start-lib/pull/16) [`479b5e0`](https://github.com/fransek/start-lib/commit/479b5e01144ba64b2776e80fde3839211f9cc7a1) Thanks [@fransek](https://github.com/fransek)! - Create a claimable Neon database in development. When the dev server starts with `DATABASE_URL` unset and the app uses a database (a schema in `src/db/schema.ts`, or auth on), the `start()` plugin creates a database on [neon.new](https://neon.new), writes its URL to `.env.local` and logs the link to claim it within 72 hours. Turn it off with `start({ claimableDatabase: false })`; builds, test runs and CI never create one. The full template's README now starts from `npm run dev`.

- [#28](https://github.com/fransek/start-lib/pull/28) [`16a59ec`](https://github.com/fransek/start-lib/commit/16a59ec05e43049970b4382af949a510a5478227) Thanks [@fransek](https://github.com/fransek)! - Add a not-found page. `NotFound` (from `@fransek/start/module`) is the router's `defaultNotFoundComponent`, swappable as `NotFound` in `defineComponents`, with the package's own exported as `DefaultNotFound`; the server answers it with a 404. Both templates now set it, along with `defaultPreload: "intent"`, `defaultPendingMs: 300`, `defaultPendingMinMs: 400` and `defaultPreloadStaleTime: 0`. **Breaking:** `LibTranslations["shell"]` gains `notFoundTitle`, `notFoundMessage` and `notFoundHome`; an application that spells out its translations rather than spreading `englishTranslations` must add them.

- [#9](https://github.com/fransek/start-lib/pull/9) [`ac5d957`](https://github.com/fransek/start-lib/commit/ac5d9573672f7cd536b2eb4e7303e4bb267625cd) Thanks [@fransek](https://github.com/fransek)! - Make auth, the database, analytics and i18n optional.
  - Auth is turned on through the Vite plugin, `start({ auth: true })`, and is off by default. Analytics is on when `POSTHOG_KEY` or `VITE_POSTHOG_KEY` is set where the app is built, and `start({ analytics })` overrides that. A feature left off is replaced by a stand-in that imports nothing, so `better-auth`, `posthog-js`, `posthog-node` and `@posthog/react` need not be installed and never reach a bundle. Without auth every request is a signed-out visitor's; without analytics `AppError` is logged but not reported, and the content security policy leaves PostHog out. **Breaking:** an application that uses auth has to turn it on, and one that uses analytics needs its PostHog key set at build time.
  - `DATABASE_URL` is only required with auth on, or when `@fransek/start/db` is imported; `BETTER_AUTH_SECRET` only in production with auth on. `better-auth`, `drizzle-orm` and `@vercel/functions` are now optional peer dependencies.
  - In `defineConfig`, `locales` (default: `en` alone), `defaultLocale` (default: the first locale), `nonLocalizedPrefixes` (default: `["/api"]`) and `sitemapPaths` (default: `["/"]`) are optional, and `name` may be one string for every locale.
  - `start.translations.ts` and `src/db/schema.ts` are optional: without them the package's own strings are English (exported as `englishTranslations` from `@fransek/start/app`), and the schema is empty.
  - `REQUEST_ID_HEADER` and `ERROR_ID_HEADER` moved to `@fransek/start/api/headers`; `analytics/middleware` still re-exports them.
  - `@fransek/create-start` scaffolds an app with none of these: no database, auth, analytics or locale routing, and no environment variables to set. Its README says how to add each one.

- [#25](https://github.com/fransek/start-lib/pull/25) [`54439ab`](https://github.com/fransek/start-lib/commit/54439ab953bbc7cbe89295485b36ec0d192ef89d) Thanks [@fransek](https://github.com/fransek)! - **Breaking:** remove `manifest` from `defineConfig`. Nothing in the package read it, so every app had to fill in colours that did nothing; delete it from `start.config.ts`. An app that serves its own `site.webmanifest` keeps its colours in that route.

- [#24](https://github.com/fransek/start-lib/pull/24) [`7e13b83`](https://github.com/fransek/start-lib/commit/7e13b834555f0fb920154d6d43a1bf74bc42194f) Thanks [@fransek](https://github.com/fransek)! - Rename the application files the package reads from `app.*` to `start.*`, so it is clear they belong to `@fransek/start`: `app.config.ts` is now `start.config.ts`, `app.translations.ts` is `start.translations.ts`, and the components file is `src/start.components.tsx`. **Deprecated:** for this release the Vite plugin still reads `app.config.ts` and `app.translations.ts` when the new name is missing, and warns once for each; the next release reads only `start.*`. To upgrade, rename the files and any import of them (for example the `Register` augmentation's `import type config from "./app.config"`). Apps that pass the plugin's `config` or `translations` option are unaffected.

- [#13](https://github.com/fransek/start-lib/pull/13) [`cd30338`](https://github.com/fransek/start-lib/commit/cd303389aa14992b44c61d9b888124c61fb4308e) Thanks [@fransek](https://github.com/fransek)! - Make the package's own React components replaceable. An application's `src/start.components.tsx` (or the file the plugin's `components` option names) default-exports `defineComponents({ ... })` from `@fransek/start/app/components`, and each component given is rendered wherever the package rendered its own: `Loading` (module and `Suspense` fallback), `AppErrorComponent` (the error card the boundaries and the router's error component show), `ErrorReference` (the id on that card and in `toast.error`) and `LinkEmail` (the auth emails' layout). The package's own are exported as `DefaultLoading`, `DefaultAppErrorComponent`, `DefaultErrorReference` and `DefaultLinkEmail`, for a replacement to wrap. **Breaking:** `Loading` takes `LoadingProps` (`className`, `data-testid`) rather than every `Spinner` prop.

### Patch Changes

- [#26](https://github.com/fransek/start-lib/pull/26) [`dfa93ef`](https://github.com/fransek/start-lib/commit/dfa93ef1f6712c4bf9ea0c792a19259e0f0dde18) Thanks [@fransek](https://github.com/fransek)! - Sign-up and sign-in work on a dev server on any localhost port. With `BETTER_AUTH_URL` unset in development, Better Auth's base URL now follows the request to whichever `localhost` or `127.0.0.1` port it came in on, instead of `http://localhost:3000`, which made `vite dev --port 3302` fail with `INVALID_ORIGIN`. Production, previews and any app with `BETTER_AUTH_URL` set are unchanged.

- [#17](https://github.com/fransek/start-lib/pull/17) [`bbb9550`](https://github.com/fransek/start-lib/commit/bbb9550ce351eadc96c963419f27893703438218) Thanks [@fransek](https://github.com/fransek)! - Fix the dev server's browser errors in an app installed from npm: the plugin now has Vite pre-bundle the dependencies the package's browser code imports (`@fransek/ui` and, when on, Better Auth's and PostHog's clients), so `use-sync-external-store/shim` no longer fails to load. The auth emails are server-only and left out of the `@fransek/start/auth` barrel, which kept `react-email` out of the browser; import them from `@fransek/start/auth/emails`.

- [#19](https://github.com/fransek/start-lib/pull/19) [`6459232`](https://github.com/fransek/start-lib/commit/6459232906db1de95bd5c2e20fc8aa017bf47c16) Thanks [@fransek](https://github.com/fransek)! - Fix `AppType` referencing itself once a mounted module's repository uses `db`. `Register` lookups now read only the key they need, so `dbSchema` no longer pulls in `appType`; before, `tsc` reported TS2502 in `start.config.ts` and every RPC call came back `unknown`.

## 0.2.0

### Minor Changes

- [#6](https://github.com/fransek/start-lib/pull/6) [`a6aecea`](https://github.com/fransek/start-lib/commit/a6aecea7198f48f3a8e51d53e891d01b476e7175) Thanks [@fransek](https://github.com/fransek)! - Add a barrel per area (`@fransek/start/error`, `@fransek/start/module`, …) alongside the per-file entry points. A barrel leaves out its area's server-only files, which the dev server would otherwise load in the browser; import those by path.

## 0.1.0

### Minor Changes

- [#3](https://github.com/fransek/start-lib/pull/3) [`e2437e5`](https://github.com/fransek/start-lib/commit/e2437e5b2dcbcb1e1885e033dcba794e1092cf26) Thanks [@fransek](https://github.com/fransek)! - First release: the `src/lib` of the fransek/start template as one tree-shakable package, with a Vite plugin (`@fransek/start/vite/plugin`) and a `Register` interface (`@fransek/start/app/register`) that connect it to an application's config, translations, Drizzle schema and API type.
