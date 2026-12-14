---
name: start-errors
description: >-
  The Result and AppError conventions of an @fransek/start app: returning
  failures as values instead of throwing, which AppError type to create and
  where, and how a failure travels from a repository through the API to a
  rendered message or toast. Use when writing or reviewing any function that
  can fail, a controller, an API client call, or error UI.
---

# Results and AppError

Every layer returns a `Result` from `evercatch` rather than throwing across a
boundary, and its error half is always an `AppError` from
`@fransek/start/error`. A failure keeps its identity (type, id, localized
message) from where it happened to the message a user sees.

## Result

A `Result` is a tuple, error first:

```ts
import { Result, ResultAsync } from "evercatch";

const [error, user] = await requireUser();
if (error) return Result.err(error);
// `user` is narrowed to the success type here.
return Result.ok(user.name);
```

- Call evercatch through its namespaces: `Result.ok`, `Result.err`,
  `Result.from`, `ResultAsync.from`, not its standalone exports.
- Wrap something that throws or rejects at the point it is called, turning
  the failure into an `AppError` there:

  ```ts
  const [error, data] = await ResultAsync.from(
    stripe.charges.create(input),
    (e) =>
      AppError.from(e, AppError.Type.EXTERNAL, {
        operation: "Charging card",
      }),
  );
  ```

- Where a failure only means a fallback value, `Result.tryOr` /
  `Result.tryOrElse` (and the `ResultAsync` pair) catch and unwrap in one
  step: `await ResultAsync.tryOr(res.json(), undefined)`.
- `InferOk<typeof fn>` (from `evercatch`) names the success type of a
  function returning a `Result`, which is how a view or store types its data
  without declaring it twice.

## Create the error where the failure originates

The repository creates it for a query (`runQuery` does it for you), the
gateway for a third-party call, the API client for a request (`invokeRPC`
does it). Layers above propagate it unchanged with `Result.err(error)`.
Don't re-wrap an `AppError` you received; to wrap an unknown value that might
already be one, use `AppError.fromInternal`, which passes an `AppError`
through untouched.

```ts
new AppError("Note not found", AppError.Type.NOT_FOUND, {
  operation: "Updating note", // what was being attempted; English, never shown
  context: { id, userId }, // for the logs; never sent to the client
});
```

The first argument is the internal message, for logs. Users see
`error.displayMessage`, which defaults to the localized message for the type
(from `start.translations.ts`); pass `displayMessage` only for a message the
type's default does not cover.

**Constructing an `AppError` reports it.** It is logged at once, and sent to
PostHog (when analytics is on) unless its type is one a caller causes. There
is no separate reporting step, so don't log it again, and don't create one
for a value you are only going to discard.

## Types

`AppError.Type.<TYPE>` decides the HTTP status, the default message and
severity, and whether it is reported:

| Type                   | Status | Use for                                                       |
| ---------------------- | ------ | ------------------------------------------------------------- |
| `VALIDATION`           | 400    | Invalid input; carries `validationErrors` per field           |
| `CLIENT`               | 400    | A response the client could not read (the app's bug)          |
| `AUTH`                 | 401    | No session where one is required (`requireUser` returns it)   |
| `FORBIDDEN`            | 403    | Signed in, but not allowed                                    |
| `NOT_FOUND`            | 404    | A row or resource that does not exist, or is not the caller's |
| `CONFLICT`             | 409    | A duplicate or stale write (`runQuery` on a unique violation) |
| `PAYLOAD_TOO_LARGE`    | 413    | A body over the limit                                         |
| `UNPROCESSABLE_ENTITY` | 422    | Well-formed input the rules reject                            |
| `RATE_LIMITED`         | 429    | Too many requests                                             |
| `SERVICE`              | 500    | A business operation that failed on the server                |
| `TECHNICAL`            | 500    | Something internal broke                                      |
| `DATABASE`             | 500    | A query failed (`runQuery` creates these)                     |
| `UNKNOWN`              | 500    | Nothing better fits                                           |
| `EXTERNAL`             | 502    | A third-party service failed                                  |
| `UNAVAILABLE`          | 503    | A dependency that is down or in maintenance                   |
| `NETWORK`              | 503    | A request that never completed (`invokeRPC` creates these)    |
| `TIMEOUT`              | 504    | Something took too long                                       |

Pass `severity` (`AppError.Severity.INFO` … `CRITICAL`) or `capture` only to
depart from the type's default. Someone else's row and a row that does not
exist should be the same `NOT_FOUND`: a distinct refusal confirms the id
exists.

## How a failure travels

1. **Repository / gateway** returns `Result.err(appError)`.
2. **Service** propagates it, or makes a decision: an empty row set becomes
   a `NOT_FOUND`, say. Repositories never decide that themselves.
3. **Controller** serializes the result with `response.json(c, result)`
   (`response.text` for a string, `response.empty` for a bodyless 204), from
   `@fransek/start/api/response`. A failure becomes the error's public
   `response()` under its type's status. Use these on every route: they are
   what make the client's types inferable. Input is validated with
   `validatePayload(target, schema)` from `@fransek/start/api`, which answers
   a `VALIDATION` error with one entry per field.
4. **API client** calls `invokeRPC(client.api...)`, which rebuilds the same
   `AppError` (same id, same message) on the other side. It does not log or
   report it again.
5. **Loader** data must survive the server-to-browser trip, so a module's
   loader resolves to a `LoaderResult` (the failure as its plain `response()`);
   `createModule` does that conversion, and `toLoaderResult` does it by hand.
   `useData(data)` rebuilds the `AppError` in the view; `useDataOrThrow(data)`
   throws it to the module's error boundary.
6. **View** decides what a failure looks like:
   - data the module cannot render without: `useDataOrThrow`, and the shell
     shows the error card with a retry;
   - a failure the user can act on next to the control that caused it:
     render `error.displayMessage`, or `error.getValidationErrorByPath("field")`
     for a field;
   - an outcome the screen would not otherwise show: `toast.error(error)` from
     `@fransek/start/toast`, which also offers the id to copy.

   Branch on the kind of failure with `error.isType(AppError.Type.AUTH)`,
   never on its message.

## What not to do

- Don't throw across a layer boundary. The exceptions are deliberate:
  `validatePayload` throws to the Hono error handler, and `useDataOrThrow`
  throws to the error boundary.
- Don't send `error.message` or `error.context` to a client, or put user
  content (an email address, a note's text) in `context` where a log line
  will do without it. Only `response()` crosses the network.
- Don't catch an `AppError` only to create a new one around it; that reports
  the same failure twice under two ids.
