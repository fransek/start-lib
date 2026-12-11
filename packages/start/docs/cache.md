# Caching

`@fransek/start/cache`

Two caches for two places. In the browser, promise caches keep a loader's
result so a page returned to renders without waiting. On the server,
`memoize` shares a read for the rest of one request, and nothing longer.

## In the browser

```ts
import { cachePromises, invalidateTags } from "@fransek/start/cache";

export const getProfile = cachePromises(
  (id: string) => invokeRPC(client.api.profiles[":id"].$get({ param: { id } })),
  {
    maxAge: 60_000,
    // A loader reports failure as a value; don't keep one.
    shouldCache: ([error]) => !error,
    tags: (id) => [`profile:${id}`],
  },
);

// After a write that changed the profile:
invalidateTags(`profile:${id}`);
```

- `cachePromises(fn, options?)`: `fn` with its promises cached by its
  arguments (or `key(...args)`). A pending call is shared, so concurrent
  callers make one request, and a rejection is dropped. The result also has
  `invalidate(...args)`, to drop one entry, or all of them with no arguments.
- `createPromiseCache(options?)`: the cache underneath, with `get(key, create,
tags?)`, `delete`, `deleteTagged` and `clear`.
- `invalidateTags(...tags)`: drops every entry under any of the tags, in every
  cache. How a write says what it changed without knowing who has it cached.
- `clearPromiseCaches()`: empties every cache. A cached result can depend on
  who is asking, so this runs on every sign-in and sign-out, through
  [`useReloadSession`](auth.md#in-components).

| Option        | What it does                                                                  |
| ------------- | ----------------------------------------------------------------------------- |
| `maxAge`      | How long an entry is served, in ms. Default: forever.                         |
| `shouldCache` | Whether a fulfilled value may stay. Pass `([error]) => !error` for `Result`s. |
| `key`         | The key for a call. Default: its arguments as JSON.                           |
| `tags`        | What the data is about: fixed, or a function of the arguments.                |

Each entry is the same promise every time it is hit, tracked so `use` can read
a settled one without suspending (see [Utilities](utils.md)).

On the server every call runs `fn`: a module-level cache there would be shared
by every request, and serve one user's data to another.

A module's `cache` option is the same cache, applied to its loader; see
[Modules](module.md).

## On the server

```ts
import { memoize } from "@fransek/start/cache";

export const getOrganization = memoize((id: string) =>
  runQuery("Getting organization", db.query.organizations.findFirst({ where: … })),
);
```

`memoize(fn, { key? })` shares `fn`'s promises for the rest of the current
request, for a read that several layers or modules make while handling one.
The store lives on the [request context](request.md) and goes with it, so
nothing is shared between users or goes stale across requests. It can within
one, though: don't wrap a read the same request may change by writing.

A rejection is dropped so the next caller retries; a resolved `err` result is
kept, so every caller sees the same failure, reported once. Outside a request,
every call runs `fn`.

A value every request may need, such as the session, belongs on the request
context instead.
