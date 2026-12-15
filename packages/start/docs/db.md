# Database

`@fransek/start/db/server`

A [Drizzle](https://orm.drizzle.team) client on Postgres, bound to the
application's schema, and `runQuery`, which turns a driver failure into a
`DATABASE` `AppError`. Server-only throughout.

## Turning it on

The database is on as soon as something imports `@fransek/start/db/server`.

1. Install `drizzle-orm`, `pg` and `@vercel/functions` (and `drizzle-kit` as a
   dev dependency, for migrations).
2. Write the schema in `src/db/schema.ts` (or the file the plugin's `dbSchema`
   option names), and register it:

   ```ts
   // start.config.ts
   declare module "@fransek/start/app/register" {
     interface Register {
       config: typeof config;
       dbSchema: typeof import("./src/db/schema");
     }
   }
   ```

3. Point drizzle-kit at the same schema:

   ```ts
   // drizzle.config.ts
   import { defineConfig } from "drizzle-kit";

   export default defineConfig({
     out: "./drizzle",
     schema: "./src/db/schema.ts",
     dialect: "postgresql",
     dbCredentials: { url: process.env.DATABASE_URL! },
   });
   ```

4. Set `DATABASE_URL`, or let the dev server create a database (below). It is
   checked when `db` is first imported, or at boot with auth on.

## A database in development

When the dev server starts with `DATABASE_URL` unset and the app uses a
database (auth is on, or the schema file exists), the plugin creates a
claimable [Neon](https://neon.new) database, writes its URL to `.env.local`
and logs a link to claim it. It needs no account.

It arrives empty, so run the migrations next (`drizzle-kit migrate`). It is
deleted after 72 hours unless claimed: claim it in Neon to keep it, or point
`DATABASE_URL` at a database of your own. Builds, test runs and CI never
create one, and `start({ claimableDatabase: false })` turns it off. If
creating one fails, the dev server starts anyway and the database client says
`DATABASE_URL` is missing when first used.

`createClaimableDatabase()` and `writeDatabaseUrl(file, database)` (from
`@fransek/start/vite/neon`) are the two steps, for a setup script of your own.

## Queries

```ts
// src/modules/todos/server/repository.ts
import { db, runQuery } from "@fransek/start/db/server";
import { todos } from "#/db/schema";
import { eq } from "drizzle-orm";

export function getTodos(ownerId: string) {
  return runQuery(
    "Getting todos",
    db.query.todos.findMany({ where: eq(todos.ownerId, ownerId) }),
    { ownerId },
  );
}
```

- `db`: the Drizzle client (`NodePgDatabase<DbSchema>`), with its `pg` pool
  as `db.$client`. Importing it from client code fails the build.
- `runQuery(description, query, context?)`: awaits the query and returns a
  `Result`, with any driver failure as a `DATABASE` error carrying the SQL,
  except a broken unique constraint, which is a `CONFLICT` (409, not captured).
  The bound parameters are left out of the error, since they are user content.
  Wrap every query in it: one that is not lets a driver exception escape as an
  unhandled rejection.

On Vercel, the pool is attached with `attachDatabasePool`, so a suspended
instance closes its connections instead of leaving them open on the database.

## Health check

`healthController`, a Hono app for uptime monitors and post-deploy checks:
`GET` answers 200 `{ status: "ok", database: "ok" }` when `select 1`
succeeds, and 503 `{ status: "error", database: "unreachable" }` with the
error's id in `x-error-id` when it does not. Both carry
`Cache-Control: no-store`, and neither reports versions or error details,
since anyone can call it.

```ts
import { healthController } from "@fransek/start/db/server";

const routes = app
  .onError(errorHandler)
  .notFound(notFoundHandler)
  .route("/health", healthController)
  .use(analyticsMiddleware);
```

Mount it before `analyticsMiddleware`, which Hono runs only for routes
registered after it: a monitor polling every minute would otherwise be most
of the `api_request` events. A failed check still reports itself, through the
`DATABASE` error it raises.
