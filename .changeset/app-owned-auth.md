---
"@fransek/start": minor
"@fransek/create-start": minor
---

**Breaking:** the application owns its Better Auth instances, so it can add plugins (such as `admin`). `createAuth(options)` from `@fransek/start/auth/create` builds the server instance with the package's defaults and merges the application's Better Auth options in: plugins run before `tanstackStartCookies`, the sections the package sets (`session`, `emailAndPassword`, …) merge one level deep, and `hooks.after` runs after the package's own. `createAuthClient(options)` from `@fransek/start/auth/create-client` builds the browser client. The application exports them as `auth` from `src/start.auth.ts` and `authClient` from `src/start.auth-client.ts` (the plugin's `authServer` and `authClient` options change the paths); without those files the package builds its own, as before. Register them as `auth` and `authClient` to type `auth.api`, `authClient` and `SessionUser` with the plugins' endpoints and fields. `@fransek/start/auth/auth` is now `@fransek/start/auth/create`, and it no longer exports `auth`: mount `auth.handler` from `@fransek/start/auth/instance`. A plugin's tables and fields go in the application's own schema. The full template ships both files.

`getAuthSession()` from `@fransek/start/auth/session` returns the user and the Better Auth session, with the plugins' fields on both. The request context's `user` is now `session` (`sessionFromRequest`), which `getUser` derives from. `/api/session` names the user's `Date` fields, so `getSession`, `useSession` and the guards see them as `Date`s rather than strings.

### Migrating

1. Import the Better Auth instance from its new path, wherever the app mounts `auth.handler` or calls `auth.api` (usually `src/server/app.ts`):

   ```diff
   - import { auth } from "@fransek/start/auth/auth";
   + import { auth } from "@fransek/start/auth/instance";
   ```

   `createAuth` and `authFeatures` move to `@fransek/start/auth/create`:

   ```diff
   - import { authFeatures } from "@fransek/start/auth/auth";
   + import { authFeatures } from "@fransek/start/auth/create";
   ```

2. Tests that fake the request context pass `session` instead of `user`, with the user inside it:

   ```diff
     fakeRequestContext({
   -   user: () => Promise.resolve(Result.ok(user)),
   +   session: () => Promise.resolve(Result.ok({ user, session })),
     });
   ```

   Code that mocks `userFromRequest` mocks `sessionFromRequest` instead, which answers `{ user, session }` or `null`. Code that called `context.user()` calls `getUser()`.

3. Anything that reads `/api/session` itself, rather than through `getSession` or `useSession`, gets `{ user, dates }` (or `null`) instead of the user. Pass it to `reviveSession` from `@fransek/start/auth/dates`.

No other step is needed: without `src/start.auth.ts` and `src/start.auth-client.ts`, the package builds the same instances as before. To add a plugin:

1. Create `src/start.auth.ts` exporting `auth = createAuth({ plugins: [...] })` and `src/start.auth-client.ts` exporting `authClient = createAuthClient({ plugins: [...] })`.
2. Add `auth: typeof import("./src/start.auth").auth` and `authClient: typeof import("./src/start.auth-client").authClient` to `Register` in `start.config.ts`.
3. Add the plugin's tables and fields to `src/db/schema.ts`, then run `db:generate` and `db:migrate`.
