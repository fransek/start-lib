# @fransek/start

The shared foundations of the [fransek/start](https://github.com/fransek/start)
template, as a package: errors and results, i18n, auth, the API seam, analytics
and the rest of the template's `src/lib`, for TanStack Start apps.

> Work in progress: nothing is published yet.

## Usage

Every source file is its own entry point. Import from the file that declares
the thing, as the template imports `#/lib/...`:

```ts
import { AppError } from "@fransek/start/error/error";
import { jsonResponse } from "@fransek/start/api/response";
```

There are no barrel files, so a bundler only pulls in what you import. The
package is ESM only, and needs Vite.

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

The server environment is validated on first import: `DATABASE_URL` is always
required, and `BETTER_AUTH_SECRET` in production.

[`examples/app`](../../examples/app) is a complete, minimal application.
