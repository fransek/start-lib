# API

`@fransek/start/api`

The application's API is a [Hono](https://hono.dev) app under `/api`. This area
turns service `Result`s into responses, validates payloads, and gives the
browser and the server one typed RPC client, whose calls come back as
`Result`s with the server's `AppError` rebuilt on the error side.

## Serving the API

Mount the Hono app through a TanStack catch-all route, and export its type:

```ts
// src/server/app.ts
import { errorHandler, notFoundHandler } from "@fransek/start/error/handlers";
import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { todosController } from "./todos";

export const app = new Hono().basePath("/api");

const routes = app
  .onError(errorHandler)
  .notFound(notFoundHandler)
  .use(csrf())
  .route("/todos", todosController);

export type AppType = typeof routes;
```

```ts
// src/routes/api/$.ts
import { createFileRoute } from "@tanstack/react-router";
import { app } from "../../server/app";

export const Route = createFileRoute("/api/$")({
  server: { handlers: { ANY: ({ request }) => app.fetch(request) } },
});
```

Register `AppType` as `appType` in [`Register`](app.md#register), so the RPC
client knows the routes.

The full template's app adds a health check, CORS and a body limit in front of
its controllers, in this order:

```ts
const routes = app
  .onError(errorHandler)
  .notFound(notFoundHandler)
  .route("/health", healthController) // before analytics: see Database
  .use(analyticsMiddleware)
  .use(cors({ origin: trustedOrigins, credentials: true }))
  .use(csrf())
  .use(limitBody()) // before Better Auth, so its endpoints are covered
  .on(["GET", "POST"], "/auth/*", (c) => auth.handler(c.req.raw))
  .route("/todos", todosController);
```

`healthController` is in [Database](db.md#health-check), `trustedOrigins`
and `limitBody` in [Security](security.md#request-bodies). `cors` and `csrf`
are Hono's own.

## Responses

Server-only, from `@fransek/start/api/response`. Every route answers with one
of these, which is what makes the client's response union, and so
`resultOf`, type-safe:

```ts
import { validatePayload } from "@fransek/start/api";
import { response } from "@fransek/start/api/response";
import { Hono } from "hono";
import z from "zod";

const createTodoSchema = z.object({ title: z.string().min(1) });

export const todosController = new Hono()
  .get("/", async (c) => response.json(c, await getTodos()))
  .post("/", validatePayload("json", createTodoSchema), async (c) =>
    response.json(c, await createTodo(c.req.valid("json").title), 201),
  )
  .delete("/:id", async (c) =>
    response.empty(c, await deleteTodo(c.req.param("id"))),
  );
```

- `response.json(c, result, status?)`: the data as JSON, or the error's
  `response()` under the status its type maps to.
- `response.text(c, result, status?)`: a `text/plain` success.
- `response.empty(c, result, status?)`: a bodyless 204. The success side must be
  `void` or `null`, so a service that still returns a payload is a type error.

A failure is always JSON, whichever is used, and carries the `x-error-id`
header.

## Validation

`validatePayload(target, schema)` validates part of a request against a Zod
schema (`"json"`, `"query"`, `"param"`, `"form"`, `"header"` or `"cookie"`) and
exposes the parsed value as `c.req.valid(target)`. A failure is a `VALIDATION`
`AppError` with one `validationErrors` entry per issue, so the client gets the
same field-level errors a form renders.

## The RPC client

`api` is a typed [Hono RPC client](https://hono.dev/docs/guides/rpc) for
`AppType`, rooted at `/api`, so `api.todos` calls `/api/todos`. Pair each call
with `resultOf`:

```ts
import { api, resultOf } from "@fransek/start/api";

export async function createTodo(title: string) {
  return await resultOf(api.todos.$post({ json: { title } }));
}

const [error, todo] = await createTodo("Write docs");
if (error) return toast.error(error);
```

`resultOf(request, errorOptions?)` resolves to a `Result`:

- a connection that never completed is a `NETWORK` error;
- a failure is the `AppError` the server reported, rebuilt with its id;
- a failure the app did not serve (a platform 502 or 504) is typed from its
  status and reported here, since nothing on the server reported it;
- a success is read by its media type: JSON, text, or `null` for 204;
- a success body that will not parse is a `CLIENT` error.

Every call sends the page's locale in the `x-locale` header, so a response is
in the language of the page that made it.

`createRpcClient<T>()` builds another client the same way, rooted at `/`, for
a Hono app typed apart from `AppType`.

### In-process calls

A route loader runs on the server during SSR and in the browser after it. The
client works in both: over HTTP in the browser, and on the server as a
function call into the API in the same process, through the `fetchApi` the
server entry put on the [request context](request.md). Set it up with
`createInProcessFetch(app.fetch, getRequest)` in `src/server.ts`.
`isInProcessRequest(request)` tells the two apart; the
[analytics middleware](analytics.md) uses it to skip them.

## Loader data

Loader data crosses from the server to the browser, where an `AppError` would
arrive as a plain `Error`. So a loader returns its `Result` with the error's
public `response()` instead, and the component rebuilds the `AppError`:

```tsx
import { api, resultOf, toLoaderResult, useData } from "@fransek/start/api";

// Outside the route, so the loader's type does not depend on the route.
async function loadTodos() {
  return toLoaderResult(await resultOf(api.todos.$get()));
}

export const Route = createFileRoute("/$locale/")({
  loader: () => loadTodos(),
  component: Todos,
});

function Todos() {
  const loaderData = Route.useLoaderData();
  const [error, todos] = useData(loaderData);
  if (error) return <p role="alert">{error.displayMessage}</p>;
  return <TodoList todos={todos} />;
}
```

- `toLoaderResult(result)` makes a `Result` safe for the router to hold, as a
  `LoaderResult<TData>`.
- `useData(source)` unwraps a `LoaderResult`, or a promise for one: a promise
  suspends via `use`, a settled result is read directly. The failure stays a
  value, the same `AppError` across renders.
- `useDataOrThrow(source)` throws a failure to the nearest error boundary, for
  data the component cannot render without.
- `mapLoaderData(source, fn)` hands the parsed result to `fn` as a promise
  React can read without suspending when the loader has already settled, for
  seeding a store. Create it once, not during render.
- `LoaderData<typeof loader>` is the prop type for a component handed a
  loader's result or its promise.

[Modules](module.md) wrap this pattern: `createModule` turns an API client
function into a route loader and a component that reads it.

## Other exports

- `mapStatusToErrorType(status)` and `mapErrorTypeToStatus(type)`.
- `getRequestId()`: the current request's id on the server, `undefined`
  elsewhere.
- `REQUEST_ID_HEADER` (`x-request-id`) and `ERROR_ID_HEADER` (`x-error-id`).
- `OkOf`, `AppErrorTypeOf`, `ResponseErrorTypeOf`, `AnyAppResult` and
  `AnyLoaderResult`: types that read each side of a `Result` from its own
  branch.
