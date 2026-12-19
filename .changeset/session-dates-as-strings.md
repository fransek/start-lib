---
"@fransek/start": minor
"@fransek/create-start": minor
---

**Breaking:** `/api/session` sends the user as plain JSON, without the `dates` list, and the browser no longer turns any field back into a `Date`. `getSession`, `navigationSession`, `useSession`, the root route's `session` context and the guards are typed as the new `SerializedSessionUser` from `@fransek/start/auth/session`, which is `SessionUser` with its `Date` fields as ISO strings. That type now matches what Hono's RPC client sees on the wire. The server render gets the same strings as the browser, since it also reads the session through `/api/session`. `getUser()` and `SessionUser` on the server are unchanged. `getSession`'s published type also includes the registered plugins' fields now (`role`, `banExpires`), which it had lost. `serializeSession`, `reviveSession` and `SerializedSession` are removed.

### Migrating

1. Where a component or route took the user from `useSession` or a guard as `SessionUser`, type it `SerializedSessionUser` instead.
2. Parse a plugin's date field where it is used, for example `new Date(user.banExpires)`.
