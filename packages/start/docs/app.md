# App and config

`@fransek/start/app`, `@fransek/start/config` and `@fransek/start/vite`

The package reads a few of the application's own files: its config, the
strings the package shows a user, its Drizzle schema and its replacement
components. The Vite plugin connects them through virtual modules and turns
the optional features on or off; the `Register` interface gives them their
types.

## The Vite plugin

```ts
// vite.config.ts
import { start } from "@fransek/start/vite/plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [start(), tanstackStart(), viteReact()],
});
```

Add it before `tanstackStart()`. Paths are relative to the Vite root.

| Option              | Default                                                     | What it does                                                                                  |
| ------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `config`            | `start.config.ts`                                           | The config, built with `defineConfig`. Required.                                              |
| `translations`      | `start.translations.ts`, or English when it is missing      | The package's own strings, per locale. See [Translations](#translations).                     |
| `dbSchema`          | `src/db/schema.ts`, or empty when it is missing             | The Drizzle schema module that types and binds [`db`](db.md).                                 |
| `components`        | `src/start.components.tsx`, or none when it is missing      | Replacements for the package's components. See [Swapping components](#swapping-components).   |
| `auth`              | `false`                                                     | Turns on [auth](auth.md). Needs a schema file with the Better Auth tables.                    |
| `analytics`         | on when `POSTHOG_KEY` or `VITE_POSTHOG_KEY` is set at build | Turns on [analytics](analytics.md).                                                           |
| `claimableDatabase` | on when auth is on or the schema file exists                | Creates a claimable Neon database in dev when `DATABASE_URL` is unset. See [Database](db.md). |

A file named explicitly must exist; a default that is missing falls back as
the table says. A feature left off is replaced by a stand-in that imports
nothing, so its dependencies need not be installed and never reach a bundle.

The files were named `app.config.ts` and `app.translations.ts` up to 0.2.0.
Until the next release the plugin still reads those when the `start.*` file is
missing, and warns that they should be renamed.

The plugin also excludes the package from Vite's dependency pre-bundling
(it imports the virtual modules, which only the plugin resolves), pre-bundles
the package's own browser dependencies instead, and bundles the package into
the server build.

## `start.config.ts`

```ts
// start.config.ts
import { defineConfig } from "@fransek/start/config/config";

const config = defineConfig({
  name: "My app",
  shortName: "My app",
  theme: {
    defaultMode: "auto",
    browserColor: { light: "#f8f8f8", dark: "#121212" },
  },
  manifest: { themeColor: "#121212", backgroundColor: "#090909" },
});

export default config;

declare module "@fransek/start/app/register" {
  interface Register {
    config: typeof config;
    appType: import("./src/server/app").AppType;
  }
}
```

`defineConfig` types the config and fills in its defaults. The fields:

| Field                  | Required | What it is                                                                                       |
| ---------------------- | -------- | ------------------------------------------------------------------------------------------------ |
| `name`                 | yes      | The site's name, the title suffix and fallback title. One string, or one per locale.             |
| `shortName`            | yes      | The short form, for a header wordmark.                                                           |
| `theme.defaultMode`    | yes      | `"light"`, `"dark"` or `"auto"`, until the visitor picks. See [Theme](theme.md).                 |
| `theme.browserColor`   | yes      | `{ light, dark }`: the `theme-color` the browser paints its own UI in, per scheme.               |
| `manifest`             | yes      | `{ themeColor, backgroundColor }` for the web app manifest.                                      |
| `ogImage`              | no       | The image a shared link shows: a path under `public/` or an absolute URL. See [SEO](seo.md).     |
| `locales`              | no       | `{ [locale]: { label, ogLocale } }`. Default: `{ en: { label: "English", ogLocale: "en_US" } }`. |
| `defaultLocale`        | no       | Default: the first of `locales`.                                                                 |
| `nonLocalizedPrefixes` | no       | Paths outside the localized page tree. Default: `["/api"]`. See [i18n](i18n.md).                 |
| `sitemapPaths`         | no       | The pages `/sitemap.xml` lists, without a locale prefix. Default: `["/"]`. See [SEO](seo.md).    |

The package itself does not serve a web app manifest: `manifest`, `name` and
`shortName` are there for the application's own `site.webmanifest` route to
read.

The locales are inferred from the keys of `locales`, so every other per-locale
value (a per-locale `name`, every translation set) has to cover exactly those.

The package reads the resolved config as the default export of
`@fransek/start/app/config`, which application code may import too.

## `Register`

`Register` is how an application tells the package its own types, the way
TanStack Router's `Register` does. Augment it once, beside `start.config.ts`:

```ts
declare module "@fransek/start/app/register" {
  interface Register {
    config: typeof config;
    appType: import("./src/server/app").AppType;
    dbSchema: typeof import("./src/db/schema");
  }
}
```

| Key        | Types                                          | Until registered     |
| ---------- | ---------------------------------------------- | -------------------- |
| `config`   | `Locale`, and everything that reads the config | `Locale` is `string` |
| `appType`  | The RPC [`client`](api.md#the-rpc-client)      | A bare `Hono`        |
| `dbSchema` | [`db`](db.md) and its relational queries       | An empty schema      |

`@fransek/start/app/register` also exports the resolved types: `AppType`,
`DbSchema` and `RegisteredConfig`.

## Translations

The package shows a user a handful of strings of its own: the loading and
error states, the default message for each error type, and the emails auth
sends. An application with one locale needs nothing: they default to
English. To serve more than one, or to reword them, add `start.translations.ts`:

```ts
// start.translations.ts
import { englishTranslations, type Translations } from "@fransek/start/app";

export const translations = {
  en: englishTranslations,
  sv: {
    shell: { ... },
    errors: { ... },
    emails: { ... },
  },
} satisfies Translations;
```

`LibTranslations` is the shape of one locale's set:

- `shell`: `loading` (shown in turn while a pending state lasts),
  `errorTitle`, `errorRetry`, `errorId(id)` and `requestId(id)`, and the
  not-found page's `notFoundTitle`, `notFoundMessage` and `notFoundHome`.
- `errors`: the default `displayMessage` per [error type](error.md#types),
  with `default` for every type left out. Keep them generic: they must not
  leak internals.
- `emails`: the subjects, intros, button labels and footer of the
  verification, password reset and existing-account emails.

Spread `englishTranslations` to override only some of them.

## Swapping components

The package renders a few components of its own. Replace any of them in
`src/start.components.tsx`:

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

The package's own are exported as `DefaultLoading`,
`DefaultAppErrorComponent`, `DefaultErrorReference`, `DefaultNotFound` (from
`@fransek/start/module`) and `DefaultLinkEmail` (from `@fransek/start/email`),
so a replacement can wrap one. It must not render the component it replaces,
which would render itself. The file is loaded in the browser as well as on the
server, so a `LinkEmail` replacement brings react-email into the browser
bundle in development.

## Enabled features

`enabledFeatures` (from `@fransek/start/app`) says which of the plugin's
optional features are on: `{ auth: boolean; analytics: boolean }`. The package
reads it where a feature changes what it requires, such as the environment it
validates; an application can read it the same way.
