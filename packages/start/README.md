# @fransek/start

The shared foundations of the [fransek/start](https://github.com/fransek/start)
template, as a package: errors and results, i18n, auth, the API seam, analytics
and the rest of the template's `src/lib`, for TanStack Start apps.

## Usage

Import from an area's barrel, or from the file that declares the thing:

```ts
import { AppError } from "@fransek/start/error";
import { ErrorBoundary, Suspense } from "@fransek/start/module";
import { jsonResponse } from "@fransek/start/api/response";
```

Both tree-shake the same in a production build. A barrel leaves out the
area's server-only files, though, because the dev server does not tree-shake:
a browser importing a barrel would load them, and they fail there on import.
Import those by path, as `api/response` above; each barrel names the ones it
leaves out. `db` and `redis` are server-only throughout, so their barrels are
whole. The package is ESM only, and needs Vite.

## Setup

The package reads three of the application's own files: its config, the
strings the package shows a user, and its Drizzle schema. A Vite plugin
connects them, and a `Register` interface types them.

1. Add the plugin before `tanstackStart()`:

   ```ts
   // vite.config.ts
   import { start } from "@fransek/start/vite/plugin";

   export default defineConfig({
     plugins: [start(), tanstackStart(), viteReact()],
   });
   ```

   The defaults are `app.config.ts`, `app.translations.ts` and
   `src/db/schema.ts`, relative to the Vite root; pass `config`,
   `translations` or `dbSchema` to point elsewhere.

2. Write the config, and register its type along with the API's and the
   schema's:

   ```ts
   // app.config.ts
   import { defineConfig } from "@fransek/start/config/config";

   const config = defineConfig({
     name: { en: "My app" },
     locales: { en: { label: "English", ogLocale: "en_US" } },
     defaultLocale: "en",
     // ...
   });

   export default config;

   declare module "@fransek/start/app/register" {
     interface Register {
       config: typeof config;
       appType: import("./src/server/app").AppType;
       dbSchema: typeof import("./src/db/schema");
     }
   }
   ```

3. Export the package's strings per locale:

   ```ts
   // app.translations.ts
   import type { Translations } from "@fransek/start/app/translations";

   export const translations = { en: { shell: { ... }, errors: { ... }, emails: { ... } } } satisfies Translations;
   ```

4. Include the Better Auth tables in the schema; see
   [`examples/app/src/db/schema.ts`](../../examples/app/src/db/schema.ts).

### Error types of your own

`AppError` has built-in types (`NOT_FOUND`, `VALIDATION`, …). Add your own
under `errorTypes` in `app.config.ts`, each with the status it is served with:

```ts
errorTypes: {
  PAYMENT_REQUIRED: { status: 402 },
  UPSTREAM_DOWN: { status: 503, severity: "CRITICAL", capture: false },
},
```

They join `AppError.Type` and `ErrorType`, and travel through the API and back
like the built-in ones. Severity defaults to `WARNING` below 500 and `ERROR`
from 500 up, and only types from 500 up are sent to analytics unless `capture`
says otherwise. A message for one goes under `errors` in
`app.translations.ts`; without it, the type shows `errors.default`. Where a
custom type shares a status with a built-in one, a response with that status
and an unreadable body is read as the built-in type.

The server environment is validated on first import: `DATABASE_URL` is always
required, and `BETTER_AUTH_SECRET` in production.

[`examples/app`](../../examples/app) is a complete, minimal application.
