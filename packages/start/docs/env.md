# Environment

`@fransek/start/env`

The environment variables the package reads, parsed with Zod when first
imported. A bad environment fails with one error that lists every missing or
malformed variable, rather than the first one hit at runtime.

## Variables

Every variable is optional unless a feature that needs it is on. A blank
variable counts as unset, because copying an `.env.example` leaves every
variable present and empty.

| Variable                                                                         | Needed for                         | Notes                                                                                   |
| -------------------------------------------------------------------------------- | ---------------------------------- | --------------------------------------------------------------------------------------- |
| `DATABASE_URL`                                                                   | [Database](db.md), [auth](auth.md) | Checked at boot with auth on; otherwise when `db` is first imported.                    |
| `BETTER_AUTH_SECRET`                                                             | [Auth](auth.md) in production      | At least 32 characters. Outside production Better Auth falls back to a built-in secret. |
| `BETTER_AUTH_URL`                                                                | [Auth](auth.md)                    | The app's origin, where it is not on Vercel. See [Security](security.md#origins).       |
| `POSTHOG_KEY`, `POSTHOG_HOST`                                                    | [Analytics](analytics.md)          | The server's PostHog project key and host.                                              |
| `VITE_POSTHOG_KEY`, `VITE_POSTHOG_HOST`                                          | [Analytics](analytics.md)          | The browser's, inlined at build. Use the same project as `POSTHOG_KEY`.                 |
| `RESEND_API_KEY`, `EMAIL_FROM`                                                   | [Email](email.md)                  | Both or neither. `EMAIL_FROM` is a sender on a domain verified with Resend.             |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`                             | [Redis](redis.md)                  | Both or neither.                                                                        |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN`                                           | [Redis](redis.md)                  | The names the Vercel Marketplace sets; folded into the `UPSTASH_*` pair.                |
| `VERCEL_ENV`, `VERCEL_URL`, `VERCEL_BRANCH_URL`, `VERCEL_PROJECT_PRODUCTION_URL` | [Security](security.md#origins)    | Set by Vercel.                                                                          |
| `NODE_ENV`                                                                       |                                    | `production` makes the auth secret required and turns off console email.                |

A pair given by half fails at boot, rather than on the first email or Redis
call.

## `serverEnv`

Server-only, from `@fransek/start/env/server`:

```ts
import { serverEnv } from "@fransek/start/env/server";

if (serverEnv.RESEND_API_KEY) { ... }
```

`serverEnv` is validated against the features the application turned on
(`enabledFeatures`, see [App and config](app.md#enabled-features)) and against
`NODE_ENV`. In client code `process.env` is empty, so never import it there.

`parseServerEnv(source, features?)` parses another source the same way, for
tests:

```ts
import { parseServerEnv } from "@fransek/start/env/server";

parseServerEnv({ ...process.env, NODE_ENV: "production" }, { auth: true });
```

## Checking before a deploy

```bash
fransek-start check-env
```

The package's command line validates the environment it runs in the way the
built server will when it starts: under production rules, against the
features the app's Vite config turns on. It resolves `vite.config.ts` for
those, so run it from the app's root, with the `start()` plugin in its
config. It exits non-zero with every problem listed, so a deploy that runs it
first fails on a missing or malformed variable instead of serving every
request an error. The templates run it as `pnpm env:check`, first in the
build command in `vercel.json`.

A Vercel preview runs with `NODE_ENV=production` too, so a variable scoped to
Production only fails a preview's check. Without `DATABASE_URL` on a preview,
the usual cause is Neon's Vercel integration not creating a database branch
for it, and the message says so.

## `clientEnv`

From `@fransek/start/env/client`, safe on both sides: the `VITE_` variables Vite
inlines into the client build, validated. A value is fixed when the app is
built, so changing one means rebuilding.

## Your own variables

`parseEnv(schema, source)` and `optional(schema)` (from `@fransek/start/env`)
are the helpers both are built from, for an application's own variables:

```ts
import { optional, parseEnv } from "@fransek/start/env";
import z from "zod";

export const appEnv = parseEnv(
  z.object({
    STRIPE_SECRET_KEY: z.string(),
    SLACK_WEBHOOK_URL: optional(z.url()),
  }),
  process.env,
);
```

`optional` treats a blank value as unset; `parseEnv` throws one error listing
every problem.
