# @fransek/start

The shared foundations of the [fransek/start](https://github.com/fransek/start)
template, as a package: errors and results, i18n, auth, the API seam, analytics
and the rest of the template's `src/lib`, for TanStack Start apps.

Each area has a page of its own in [`docs`](docs/README.md): what it is for,
how to turn it on, and what it exports.

## Usage

Import from an area's barrel, or from the file that declares the thing:

```ts
import { AppError } from "@fransek/start/error";
import { ErrorBoundary, Suspense } from "@fransek/start/module";
import { response } from "@fransek/start/api/response";
```

Both tree-shake the same in a production build. A barrel leaves out the
area's server-only files, though, because the dev server does not tree-shake:
a browser importing a barrel would load them, and they fail there on import.
Import those by path, as `api/response` above; each barrel names the ones it
leaves out. `db` and `redis` are server-only throughout, so their barrels are
whole. The package is ESM only, and needs Vite.

## Setup

The package reads up to three of the application's own files: its config,
the strings the package shows a user, and its Drizzle schema. A Vite plugin
connects them, and turns on the optional features; a `Register` interface
types them.

1. Add the plugin before `tanstackStart()`:

   ```ts
   // vite.config.ts
   import { start } from "@fransek/start/vite/plugin";

   export default defineConfig({
     plugins: [start(), tanstackStart(), viteReact()],
   });
   ```

   The files default to `start.config.ts`, `start.translations.ts` and
   `src/db/schema.ts`, relative to the Vite root; pass `config`,
   `translations` or `dbSchema` to point elsewhere. Only the config is
   required.

2. Write the config, and register its type along with the API's:

   ```ts
   // start.config.ts
   import { defineConfig } from "@fransek/start/config";

   const config = defineConfig({
     name: "My app",
     shortName: "My app",
     theme: { ... },
   });

   export default config;

   declare module "@fransek/start/app/register" {
     interface Register {
       config: typeof config;
       appType: import("./src/server/app").AppType;
     }
   }
   ```

3. Import the package's stylesheet after Tailwind and `@fransek/ui`, so
   Tailwind generates the utility classes its components use:

   ```css
   /* src/styles.css */
   @import "tailwindcss";
   @import "@fransek/ui";
   @import "@fransek/start";
   ```

## Swapping components

The few components the package renders itself can be replaced with the
application's own, in `src/start.components.tsx` (or the file the plugin's
`components` option names). Each one given is rendered everywhere the package
would have rendered its own:

```tsx
// src/start.components.tsx
import { defineComponents } from "@fransek/start/app/components";
import { Loading } from "./components/loading";
import { ErrorCard } from "./components/error-card";

export default defineComponents({
  Loading,
  AppErrorComponent: ErrorCard,
});
```

| Component           | Props                    | Rendered as                                                                |
| ------------------- | ------------------------ | -------------------------------------------------------------------------- |
| `Loading`           | `LoadingProps`           | the fallback of `Suspense` and every module, and the router's pending view |
| `AppErrorComponent` | `AppErrorComponentProps` | the card `ErrorBoundary`, every module and `ErrorComponent` show           |
| `ErrorReference`    | `ErrorReferenceProps`    | the id to quote, on that card and in `toast.error`                         |
| `NotFound`          | `NotFoundProps`          | the router's not-found page                                                |
| `LinkEmail`         | `LinkEmailProps`         | the layout of the auth emails                                              |

The package's own are exported as `DefaultLoading`, `DefaultAppErrorComponent`,
`DefaultErrorReference`, `DefaultNotFound` and `DefaultLinkEmail`, so a replacement can wrap one
rather than start over. It must not render the component it replaces
(`Loading`, say), which would render itself. The file is loaded in the browser
as well as on the server, so a `LinkEmail` replacement there brings react-email
with it in development.

## Optional features

An application only needs what it uses. Each feature below is left out until
it is added, and its dependencies (the optional peer dependencies) need not be
installed until then.

| Feature   | Turned on by                     | Needs installed                                                     | Environment                           |
| --------- | -------------------------------- | ------------------------------------------------------------------- | ------------------------------------- |
| Database  | importing `@fransek/start/db`    | `drizzle-orm`, `pg`, `@vercel/functions`                            | `DATABASE_URL`                        |
| Auth      | `start({ auth: true })`          | the database's, and `better-auth`                                   | `BETTER_AUTH_SECRET` in production    |
| Analytics | a PostHog key set at build       | `posthog-js`, `posthog-node`, `@posthog/react`, `@vercel/functions` | `POSTHOG_KEY`, `VITE_POSTHOG_KEY`     |
| Email     | importing `@fransek/start/email` | `resend`, `react-email`, `@react-email/render`                      | `RESEND_API_KEY`, `EMAIL_FROM`        |
| Redis     | importing `@fransek/start/redis` | `@upstash/redis`                                                    | `UPSTASH_REDIS_REST_URL` and `_TOKEN` |
| Forms     | importing `@fransek/start/form`  | `@fransek/form`                                                     |                                       |
| i18n      | more than one locale             |                                                                     |                                       |

- **Database.** Write the schema in `src/db/schema.ts` and register it as
  `dbSchema: typeof import("./src/db/schema")`. `DATABASE_URL` is checked when
  `db` is first imported, or at boot with auth on.

  In development the database needs no setup: when the dev server starts
  with `DATABASE_URL` unset and the app has a schema (or auth on), the plugin
  creates a claimable [Neon](https://neon.new) database, writes its URL to
  `.env.local` and logs a link to claim it. It arrives empty, so run the
  migrations next, and it is deleted after 72 hours unless claimed: claim it
  in Neon to keep it, or point `DATABASE_URL` at a database of your own.
  `start({ claimableDatabase: false })` turns this off; builds, test runs and
  CI never create one.

- **Auth.** With it off, every request is a signed-out visitor's: `getUser`
  answers `null`. With it on, the schema must hold the Better Auth tables
  (see [`examples/app/src/db/schema.ts`](../../examples/app/src/db/schema.ts)),
  and the application mounts `auth.handler` from
  `@fransek/start/auth/instance` under `/api/auth/*`. Its own
  `src/start.auth.ts` and `src/start.auth-client.ts` add Better Auth plugins;
  see [Auth](docs/auth.md#plugins-and-options). Auth sends email through `email`, and keeps its
  rate limits in Redis when it is configured.
- **Analytics.** On when `POSTHOG_KEY` or `VITE_POSTHOG_KEY` is set where the
  app is built (the shell or a `.env` file), since leaving PostHog out of the
  bundle can only happen then; `start({ analytics })` overrides it either way.
  With it off, `AppError` is logged but not reported, and the content security
  policy leaves PostHog out. With it on, add `analyticsMiddleware` to the API
  and `PostHogProvider` around the document. Set `analytics.requireConsent` in
  `start.config.ts` to hold browser analytics until the application's consent
  prompt calls `setAnalyticsConsent`.
- **i18n.** Without `locales` the application has one locale, `en`, and needs
  no `start.translations.ts`: the package's own strings default to English
  (`englishTranslations` in `@fransek/start/app`). To serve more than one,
  list them in `locales` (with `defaultLocale`, and `name` per locale if it
  differs), put the pages under `src/routes/$locale/`, add `localeMiddleware`
  to `src/start.ts` and `localeRewrite` to the router, and translate the
  package's strings per locale:

  ```ts
  // start.translations.ts
  import { englishTranslations, type Translations } from "@fransek/start/app";

  export const translations = {
    en: englishTranslations,
    sv: { shell: { ... }, errors: { ... }, emails: { ... } },
  } satisfies Translations;
  ```

Each feature's page in [`docs`](docs/README.md) has the full setup.

[`examples/app`](../../examples/app) is a minimal application with every
feature turned on. `@fransek/create-start` scaffolds an app with none of them
(`--template minimal`, the default) or all of them (`--template full`).
