# Errors

`@fransek/start/error`

`AppError` is the one error type the package and its applications use: an
`Error` plus what is needed to log it, report it, show it to a user and send
it over the wire. Functions that can fail return it in a `Result` rather than
throwing it.

## `AppError`

```ts
import { AppError } from "@fransek/start/error";
import { Result } from "evercatch";

function findUser(id: string) {
  const user = users.get(id);
  if (!user) {
    return Result.err(
      new AppError("User not found", AppError.Type.NOT_FOUND, {
        operation: "Loading the profile page",
        context: { id },
      }),
    );
  }
  return Result.ok(user);
}
```

`new AppError(message, type, options?)`. The message is internal, for logs;
the user sees `displayMessage`.

**Constructing one reports it.** It is logged at its severity's level and,
for the types where the failure is the app's rather than the caller's, sent to
[analytics](analytics.md). There is no separate reporting step. So create it
where the failure happens (a repository, a gateway, an API client) and pass it
up unchanged.

| Property           | What it is                                                                    |
| ------------------ | ----------------------------------------------------------------------------- |
| `type`             | What kind of failure: decides the HTTP status and default message             |
| `severity`         | `INFO`, `WARNING`, `ERROR` or `CRITICAL`; picks the log level                 |
| `displayMessage`   | Localized, safe to show a user                                                |
| `operation`        | What was being attempted. Logged and captured, never shown, so not translated |
| `context`          | Anything that helps debugging. Logged and captured, never sent to a client    |
| `validationErrors` | `{ path, message }[]`, for field-level form errors                            |
| `id`               | A UUID, the id a user quotes to find this failure in the logs                 |
| `requestId`        | The request it happened in, on the server                                     |

`AppErrorOptions` sets `operation`, `severity`, `displayMessage`,
`validationErrors`, `context`, `cause`, `id` and `requestId`, and two
switches: `disableLogging`, and `capture` to override whether it goes to
analytics.

Methods:

- `error.isType(type)` narrows the error, so a branch keeps the narrower type.
- `error.getValidationErrorByPath("email")` returns the message for a field.
- `error.response()` is the public view: `{ message, type, validationErrors,
requestId, id }`, never the internal message or context.
- `AppError.from(thrown, type, options?)` wraps an unknown thrown value,
  keeping it as `cause`.
- `AppError.fromInternal(thrown, type, options?)` does the same, but passes an
  `AppError` through untouched, so an error is never reported twice.
- `AppError.parseResponse(message, response)` rebuilds an error a server
  reported, without logging or capturing it again.

```ts
import { AppError } from "@fransek/start/error";
import { ResultAsync } from "evercatch";

const [error, data] = await ResultAsync.from(
  stripe.charges.create(charge),
  (e) =>
    AppError.from(e, AppError.Type.EXTERNAL, {
      operation: "Charging the card",
    }),
);
```

## Types

`AppError.Type` is the error's stable, public identity.

| Type                   | Status | Default severity | Captured |
| ---------------------- | ------ | ---------------- | -------- |
| `VALIDATION`           | 400    | `WARNING`        | no       |
| `CLIENT`               | 400    | `ERROR`          | yes      |
| `AUTH`                 | 401    | `WARNING`        | no       |
| `FORBIDDEN`            | 403    | `WARNING`        | no       |
| `NOT_FOUND`            | 404    | `WARNING`        | no       |
| `CONFLICT`             | 409    | `WARNING`        | no       |
| `PAYLOAD_TOO_LARGE`    | 413    | `WARNING`        | no       |
| `UNPROCESSABLE_ENTITY` | 422    | `WARNING`        | no       |
| `RATE_LIMITED`         | 429    | `WARNING`        | no       |
| `SERVICE`              | 500    | `ERROR`          | yes      |
| `TECHNICAL`            | 500    | `ERROR`          | yes      |
| `UNKNOWN`              | 500    | `ERROR`          | yes      |
| `DATABASE`             | 500    | `ERROR`          | yes      |
| `EXTERNAL`             | 502    | `ERROR`          | yes      |
| `UNAVAILABLE`          | 503    | `ERROR`          | yes      |
| `NETWORK`              | 503    | `WARNING`        | yes      |
| `TIMEOUT`              | 504    | `ERROR`          | yes      |

The types left uncaptured are the ones a caller causes by asking for something
it may not have: they are the app working, and are still logged. `CONFLICT`
is a write that clashes with what is already there: a name someone else took
(`runQuery` returns one for a broken unique constraint) or a stale update.
`UNAVAILABLE` is a dependency the app needs being down or switched off for
maintenance, where `EXTERNAL` is one that answered wrongly; a bare 503 from
in front of the app is also read as `UNAVAILABLE`. `CLIENT` is a
response the client could not read, which is the app's bug. `NETWORK` is
mostly the visitor's own connection, but also how an outage in front of the
app shows up.

The tables are exported as `ERROR_TYPE_STATUS_CODE_MAP`,
`ERROR_TYPE_DEFAULT_SEVERITY` and `ERROR_TYPE_DEFAULT_CAPTURE`. The default
display message per type comes from the `errors` [translations](app.md#translations).

A failed response is typed from its body when the app served it, and from its
status otherwise (`mapStatusToErrorType`); a status with no type of its own,
such as 405 or 410, becomes `UNKNOWN`.

## Hono handlers

Server-only, from `@fransek/start/error/handlers`. Register them on the API:

```ts
// src/server/app.ts
import { errorHandler, notFoundHandler } from "@fransek/start/error/handlers";
import { Hono } from "hono";

export const app = new Hono().basePath("/api");

const routes = app
  .onError(errorHandler)
  .notFound(notFoundHandler)
  .route("/todos", todosController);

export type AppType = typeof routes;
```

- `errorHandler` turns anything thrown into an `ErrorResponse`. A Hono
  `HTTPException` (malformed JSON, a cross-site form post) keeps its status;
  anything else escaped a layer that should have returned it, and is a
  `CRITICAL` `SERVICE` error.
- `notFoundHandler` answers an unknown route with a `NOT_FOUND` response,
  without logging it.
- `payloadTooLargeHandler` is the `onError` for Hono's `bodyLimit`.

All three set the `x-error-id` header, as [`response.json`](api.md) does.

## Schemas and types

`errorResponseSchema` and `validationErrorSchema` are Zod schemas for the
wire format. `ErrorResponse`, `ErrorType`, `ErrorSeverity`, `ValidationError`
and `AppErrorOptions` are exported as types.
