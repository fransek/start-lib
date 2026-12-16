# Auth

`@fransek/start/auth`

Email-and-password accounts through [Better Auth](https://www.better-auth.com),
with the session resolved on the server, so the first render already knows
who is signed in.

## Turning it on

Auth is off by default, and every request is a signed-out visitor's: `getUser`
answers `null`. To turn it on:

1. Install `better-auth`, `drizzle-orm`, `pg` and `@vercel/functions`.
2. Pass `auth: true` to the plugin: `start({ auth: true })`.
3. Add the Better Auth tables (`user`, `session`, `account`, `verification`)
   to `src/db/schema.ts`; see
   [`examples/app/src/db/schema.ts`](../../../examples/app/src/db/schema.ts).
   Register the schema and run the migrations; see [Database](db.md).
4. Mount Better Auth and the session endpoint on the API:

   ```ts
   // src/server/app.ts
   import { auth } from "@fransek/start/auth/auth";
   import { sessionController } from "@fransek/start/auth/session-controller";

   const routes = app
     .onError(errorHandler)
     .notFound(notFoundHandler)
     .use(csrf())
     .on(["GET", "POST"], "/auth/*", (c) => auth.handler(c.req.raw))
     .route("/session", sessionController)
     .route("/todos", todosController);
   ```

5. Put the session in router context, for `useSession` and the route guards:

   ```ts
   // src/routes/__root.tsx
   import { createRootRoute } from "@fransek/start/auth";

   export const Route = createRootRoute({
     beforeLoad: () => ({ origin: getOrigin() }),
     // …
   });
   ```

   `createRootRoute` and `createRootRouteWithContext` take the same options
   as the router's own and add `session`, the signed-in user or `null`, to
   every route's context. The root's own `beforeLoad` runs once the session
   is in and sees it in its context. The `context` option does not, because
   the router runs it before any `beforeLoad`. With the router's
   `createRootRoute` instead, `useSession` and the guards throw.

   In the browser a navigation answers with the session it last knew — the
   one the server rendered with, at first — and asks `/api/session` again in
   the background once a minute has passed, so no navigation waits on it.
   Only after `useReloadSession` does the next navigation wait for the
   server's answer, so a sign-in or sign-out never renders a page with the
   old session.

6. Set `BETTER_AUTH_SECRET` (32 characters or more) in production. With auth
   on, `DATABASE_URL` is checked at boot.

Auth sends its emails through [email](email.md), and keeps its rate limits and
verification tokens in [Redis](redis.md) when that is configured.

## Better Auth plugins

With auth enabled, put server plugins and browser plugins in separate files.
Both files are optional and default to empty lists. The server runs the
application plugins in order and adds `tanstackStartCookies()` last.

For example, to enable the [Admin plugin](https://better-auth.com/docs/plugins/admin),
add these files and apply the plugin's schema changes to your Drizzle tables
and migrations before deploying.

```ts
// src/start.auth.ts
import { admin } from "better-auth/plugins";

export default [admin()] as const;
```

```ts
// src/start.auth-client.ts
import { adminClient } from "better-auth/client/plugins";

export default [adminClient()] as const;
```

Add the two types to your existing `Register` in `start.config.ts` so TypeScript
knows about methods such as `auth.api.listUsers` and `authClient.admin.listUsers`.
Keep the server import type-only here so its dependencies stay out of the browser.

```ts
declare module "@fransek/start/app/register" {
  interface Register {
    authPlugins: typeof import("./src/start.auth").default;
    authClientPlugins: typeof import("./src/start.auth-client").default;
  }
}
```

For other file locations, set `authPlugins` and `authClientPlugins` to paths
relative to the project root in the Vite `start()` options and update the
type imports to match. For a server-only plugin, omit the client file and key.

The Admin plugin manages users. You still need to assign the first admin and
authorize your own routes on the server. Use `auth.api.getSession` for
plugin-specific fields such as `user.role`. The package's `SessionUser`
exposes only the common fields.

## On the server

Server-only, from `@fransek/start/auth/session`:

```ts
import { requireUser } from "@fransek/start/auth/session";

export async function getTodos() {
  const [error, user] = await requireUser();
  if (error) return Result.err(error);
  return await todosRepository.findByOwner(user.id);
}
```

- `getUser()`: the signed-in `SessionUser` (`{ id, name, email, image? }`), or
  `null`, as a `Result`. A signed-out visitor is not a failure. The lookup is
  the request context's, so it runs once however many services ask.
- `requireUser()`: the same, but no session is an `AUTH` failure, a 401 once
  serialized.

`auth` (from `@fransek/start/auth/auth`) is the Better Auth instance itself, for
`auth.handler` and `auth.api`. `authFeatures` says what the sign-in page may
offer: `passwordReset` (off in production without email) and
`emailVerification` (on only where email reaches a real inbox).

## In components

```tsx
import { signOut, useReloadSession, useSession } from "@fransek/start/auth";
import { toast } from "@fransek/start/toast";

function Account() {
  const user = useSession();
  const reloadSession = useReloadSession();

  if (!user) return <Link to="/$locale/sign-in">Sign in</Link>;

  async function handleSignOut() {
    const [error] = await signOut();
    if (error) return toast.error(error);
    await reloadSession();
  }

  return <button onClick={() => void handleSignOut()}>Sign out</button>;
}
```

- `useSession()`: the signed-in user, or `null`, from the root route's
  context.
  There is no pending state: by the time anything renders, it is known.
- `useReloadSession()`: call its result after anything that changes who is
  signed in. It empties the [promise caches](cache.md) and the router's cache,
  optionally navigates (`reloadSession({ to: "/$locale", params })`), and
  reloads the routes. Changing the cookie alone tells the router nothing.
- `signOut()`: signs out and, once that succeeded, drops the analytics
  identity.
- `authClient`: Better Auth's browser client, for sign-in, sign-up and the
  rest of its API.
- `processAuthRequest(request, options?)`: turns an `authClient` call into a
  `Result`. A rejection is a `NETWORK` error, an error answer `AUTH` (or
  `RATE_LIMITED` for a 429). Pass `messagesByCode` to localize the Better Auth
  error codes you expect, since its own messages are English only:

  ```ts
  const [error, data] = await processAuthRequest(
    authClient.signIn.email({ email, password }),
    {
      description: "Signing in",
      messagesByCode: {
        INVALID_EMAIL_OR_PASSWORD: {
          en: "Wrong email or password",
          sv: "Fel e-post eller lösenord",
        },
      },
    },
  );
  ```

- `getSession()`: asks the server who is signed in. In the browser it is
  cached for a minute; any failure degrades to signed-out. The root route
  calls it, so a route reads `context.session` instead.

## Protected pages

`requireSignedIn(options, { signIn })` is for a route's `beforeLoad`: it
returns `{ session }` with the signed-in user, so the page reads it without a
`null` check, or throws whatever `signIn` builds from the path the visitor
asked for. The app keeps its own sign-in route and search param, and the
router type-checks them:

```tsx
import { requireSignedIn } from "@fransek/start/auth";
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/$locale/account")({
  beforeLoad: (options) =>
    requireSignedIn(options, {
      signIn: (returnTo) =>
        redirect({
          to: "/$locale/sign-in",
          params: options.params,
          search: { redirect: returnTo },
        }),
    }),
  component: () => <p>{Route.useRouteContext().session.email}</p>,
});
```

Put it in a layout route's `beforeLoad` to protect every page under it.

The sign-in page reads the path back with `returnPath(value, current?)`, which
answers it only when it stays on this site: an absolute URL,
`//evil.example`, `/\evil.example` and the like are `undefined`, so the
parameter cannot be used as an open redirect. Pass the sign-in page's own
pathname as `current` to drop a path back to it as well. Then send a
signed-in visitor on with `redirectSignedIn(options, { home })`, which throws
what `home` builds for a signed-in visitor, and go there after signing in:

```tsx
export const Route = createFileRoute("/$locale/sign-in")({
  validateSearch: z.object({
    redirect: z.string().optional().catch(undefined),
  }),
  beforeLoad: (options) => {
    const { params, search, location } = options;
    const returnTo = returnPath(search.redirect, location.pathname);
    redirectSignedIn(options, {
      home: () =>
        returnTo
          ? redirect({ href: returnTo })
          : redirect({ to: "/$locale", params }),
    });
    return { returnTo };
  },
});

// After a successful sign-in:
await reloadSession(returnTo ? { href: returnTo } : { to: "/$locale", params });
```

The full `create-start` template does all of this for its account page.

## Behaviour worth knowing

| Constant                              | Value  | What it limits                                                                                                                              |
| ------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `RESET_TOKEN_TTL_SECONDS`             | 1 hour | How long a password-reset link works. The email quotes it.                                                                                  |
| `VERIFICATION_EMAIL_INTERVAL_SECONDS` | 60 s   | The shortest gap between two verification emails to one address.                                                                            |
| `SESSION_COOKIE_CACHE_SECONDS`        | 5 min  | How long a session is trusted from the signed cookie, and so how long a session revoked elsewhere keeps working on a device that cached it. |

- Signing up with an address that already has an account answers as if it
  worked, and mails the owner instead, so the form cannot reveal who has an
  account.
- Emails are sent after the response, so their timing reveals nothing either.
- Rate limiting is always on, counted in Redis when configured and in memory
  otherwise (per instance, on Vercel).
- A password reset revokes every session, and clears the caller's cookie
  cache.
- Better Auth logs through the package's [log](log.md).

`allowOncePer(key, seconds)` (from `@fransek/start/auth/throttle`) is the
throttle behind the verification email limit, for other places that need one:
true for the first caller in each window. A Redis failure allows the call.

`redisSecondaryStorage(redis)` is the Better Auth secondary storage on Redis
that auth uses, with its keys under `better-auth:`.

## The emails

`verificationEmail`, `resetPasswordEmail` and `existingAccountEmail` (from
`@fransek/start/auth/emails`) build the three messages, in the locale of the
request that triggered them. Their strings are the `emails`
[translations](app.md#translations), and their layout is `LinkEmail`, which an
application can [replace](app.md#swapping-components).
