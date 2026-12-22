# @fransek/start documentation

One page per area of the package. Each says what the area is for, how to turn
it on, and what it exports, with examples. The [package README](../README.md)
covers installing the package and the setup every application needs; start
there.

Every area has a barrel (`@fransek/start/<area>`), and every file is also an
entry of its own (`@fransek/start/<area>/<file>`). A barrel leaves out the
area's server-only files, so the pages below import those by path. Both forms
tree-shake the same in a production build.

## Wiring

| Page                     | Area                    | What it is for                                                                        |
| ------------------------ | ----------------------- | ------------------------------------------------------------------------------------- |
| [App and config](app.md) | `app`, `config`, `vite` | The Vite plugin, `start.config.ts`, `Register`, translations and swappable components |
| [Request](request.md)    | `request`               | The server entry, and the per-request context every server read goes through          |
| [Environment](env.md)    | `env`                   | Validated server and client environment variables                                     |

## Errors and data

| Page                 | Area     | What it is for                                                                  |
| -------------------- | -------- | ------------------------------------------------------------------------------- |
| [Errors](error.md)   | `error`  | `AppError`, its types and severities, and the Hono error handlers               |
| [API](api.md)        | `api`    | Hono responses, payload validation, the typed RPC client and loader data        |
| [Modules](module.md) | `module` | `createModule`, error boundaries, suspense and the components the package draws |
| [Database](db.md)    | `db`     | The Drizzle client and `runQuery`                                               |
| [Redis](redis.md)    | `redis`  | The optional Upstash client                                                     |
| [Caching](cache.md)  | `cache`  | Browser promise caches with tags, and per-request memoization on the server     |
| [Events](event.md)   | `event`  | A typed event bus for modules that must not import each other                   |

## Features

| Page                      | Area        | What it is for                                                     |
| ------------------------- | ----------- | ------------------------------------------------------------------ |
| [Auth](auth.md)           | `auth`      | Better Auth, the session, and the hooks that read and reload it    |
| [Email](email.md)         | `email`     | Sending React Email messages through Resend, or the console in dev |
| [Analytics](analytics.md) | `analytics` | PostHog: error capture, the API request event and identity         |
| [i18n](i18n.md)           | `i18n`      | Locales, localized routing, translations and formatting            |

## Pages and the browser

| Page                    | Area       | What it is for                                                           |
| ----------------------- | ---------- | ------------------------------------------------------------------------ |
| [SEO](seo.md)           | `seo`      | Head tags, canonical and `hreflang` links, sitemap, robots.txt, manifest |
| [Security](security.md) | `security` | Security headers, the content security policy and its nonce, origins     |
| [Theme](theme.md)       | `theme`    | Light, dark and system modes without a flash on load                     |
| [Forms](form.md)        | `form`     | `@fransek/ui` controls bound to `@fransek/form` fields                   |
| [Toasts](toast.md)      | `toast`    | Non-blocking notices, including `AppError`s                              |
| [Logging](log.md)       | `log`      | Structured console logging tied to the request                           |
| [Utilities](utils.md)   | `utils`    | Promises React can read without suspending                               |

## Conventions the pages assume

- **Results, not throws.** Functions that can fail return an
  [evercatch](https://www.npmjs.com/package/evercatch) `Result` tuple,
  `[error, data]`, with an `AppError` on the error side. Check `error` and
  `data` narrows.
- **An `AppError` reports itself.** Constructing one logs it and, for the types
  that mean the app failed, sends it to analytics. Create it where the failure
  happens and pass it up unchanged.
- **Request data comes from the request context.** The locale, the user, the
  origin and the request id are read through `getLocale`, `getUser`,
  `getOrigin` and `getRequestId`, never from a header or cookie directly.
- **Server-only means server-only.** A file marked server-only reads
  `process.env` or a Node SDK, and fails if a browser imports it.
