---
"@fransek/start": minor
"@fransek/create-start": minor
---

**Breaking:** the session lives in router context instead of the root route's loader data. `@fransek/start/auth` exports `createRootRoute` and `createRootRouteWithContext`, which take the router's own options and add `session` (the signed-in user or `null`) to every route's context. The root's own `beforeLoad` runs after the session is in and sees it. `useSession()` reads the session from there, and it and the guards throw when the root route came from `@tanstack/react-router` instead, rather than reading every visitor as signed out. In the browser a navigation no longer waits on `/api/session`: it uses the session it last knew (the one the server rendered with, at first) and refreshes it in the background once it is a minute old. Only after `useReloadSession` does a navigation wait for the server.

Two route guards replace `requireSession`: `requireSignedIn(options, { signIn })` returns `{ session }` with the user or throws what `signIn` builds from the requested path, and `redirectSignedIn(options, { home })` throws what `home` builds for a signed-in visitor. `returnPath` is unchanged. The full template's root, account and sign-in routes use them.

Migrating:

- Root route: import `createRootRoute` (or `createRootRouteWithContext`) from `@fransek/start/auth` instead of `@tanstack/react-router`, and delete `loader: { handler: () => getSession(), staleReloadMode: "blocking" }` and `shouldReload: shouldReloadSession`. The root's other options, its `beforeLoad` included, stay as they are. A root loader that returned more than the session can keep its other fields as a plain `loader`.
- `shouldReloadSession` is removed with nothing in its place; the root route asks for the new session during `useReloadSession`'s navigation.
- `requireSession(location, (returnTo) => redirect(…))` becomes `requireSignedIn(options, { signIn: (returnTo) => redirect(…) })`, called with the whole `beforeLoad` options. The context key is `session` instead of whatever the route returned (the full template used `user`).
- A sign-in page's `if (await getSession()) throw redirect(…)` in `beforeLoad` becomes `redirectSignedIn(options, { home: () => redirect(…) })`.
- Code reading the session with `getRouteApi(rootRouteId).useLoaderData()` or from a route's `context` should use `useSession()` or `context.session`.
