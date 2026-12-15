---
"@fransek/start": minor
"@fransek/create-start": minor
---

**Breaking:** the session lives in router context instead of the root route's loader data. Spread `sessionRoute()` from `@fransek/start/auth` into the root route; every route's context then has `session`, the signed-in user or `null`, and `useSession()` reads it from there. Pass the root's own `beforeLoad`, if it has one, to `sessionRoute` instead of writing it beside the spread, which would replace it: `useSession` and the guards now throw when the root context has no `session`, rather than reading every visitor as signed out. In the browser a navigation no longer waits on `/api/session`: it uses the session it last knew (the one the server rendered with, at first) and refreshes it in the background once it is a minute old. Only after `useReloadSession` does a navigation wait for the server.

Two route guards replace `requireSession`: `requireSignedIn(options, { signIn })` returns `{ session }` with the user or throws what `signIn` builds from the requested path, and `redirectSignedIn(options, { home })` throws what `home` builds for a signed-in visitor. `returnPath` is unchanged. The full template's root, account and sign-in routes use them.

Migrating:

- Root route: replace `loader: { handler: () => getSession(), staleReloadMode: "blocking" }` and `shouldReload: shouldReloadSession` with `...sessionRoute()`. Move an existing root `beforeLoad` into it: `...sessionRoute(() => ({ origin: getOrigin() }))`. A root loader that returned more than the session can keep its other fields as a plain `loader`.
- `shouldReloadSession` is removed with nothing in its place; `sessionRoute` handles the reload during `useReloadSession`'s navigation.
- `requireSession(location, (returnTo) => redirect(…))` becomes `requireSignedIn(options, { signIn: (returnTo) => redirect(…) })`, called with the whole `beforeLoad` options. The context key is `session` instead of whatever the route returned (the full template used `user`).
- A sign-in page's `if (await getSession()) throw redirect(…)` in `beforeLoad` becomes `redirectSignedIn(options, { home: () => redirect(…) })`.
- Code reading the session with `getRouteApi(rootRouteId).useLoaderData()` or from a route's `context` should use `useSession()` or `context.session`.
