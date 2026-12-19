import type {
  AnyContext,
  ContextReturnType,
  Register,
  RootRoute,
  RootRouteOptions,
} from "@tanstack/react-router";
import { createRootRoute as createRouterRootRoute } from "@tanstack/react-router";
import { navigationSession } from "./loader";
import type { SerializedSessionUser } from "./session";

/** What the root route adds to the context of every route. */
export interface SessionContext {
  /** The signed-in user, or `null`. */
  session: SerializedSessionUser | null;
}

// The session is resolved in `beforeLoad`, but typed as if the root's route
// context function returned it: that puts it in every descendant's context
// without adding it to the router context, which `createRouter` would then
// demand from the app.
type WithSession<TRouteContextFn> = () => ContextReturnType<TRouteContextFn> &
  SessionContext;

// `beforeLoad` and everything after it see the session; the `context` option
// does not, because the router runs it before any `beforeLoad`.
type SessionRootRouteOptions<
  TRegister,
  TSearchValidator,
  TRouterContext,
  TRouteContextFn,
  TBeforeLoadFn,
  TLoaderDeps extends Record<string, any>,
  TLoaderFn,
  TSSR,
  TServerMiddlewares,
  THandlers,
> = Omit<
  RootRouteOptions<
    TRegister,
    TSearchValidator,
    TRouterContext & SessionContext,
    TRouteContextFn,
    TBeforeLoadFn,
    TLoaderDeps,
    TLoaderFn,
    TSSR,
    TServerMiddlewares,
    THandlers
  >,
  "context"
> &
  Pick<
    RootRouteOptions<
      TRegister,
      TSearchValidator,
      TRouterContext,
      TRouteContextFn,
      TBeforeLoadFn,
      TLoaderDeps,
      TLoaderFn,
      TSSR,
      TServerMiddlewares,
      THandlers
    >,
    "context"
  >;

type AnyBeforeLoad = (options: { context: object }) => unknown;

/**
 * `createRootRoute` from `@tanstack/react-router`, with the signed-in user
 * resolved into every route's context as `session` — where `useSession`,
 * `requireSignedIn` and `redirectSignedIn` read it. Use it in place of the
 * router's for the root route of an app with auth on; the options are the
 * same. The root's own `beforeLoad` runs after the session is in, and sees it
 * in its context. The `context` option runs before any `beforeLoad`, so it
 * does not.
 *
 * In the browser a navigation does not wait for the session unless it has
 * just changed; see `navigationSession`.
 *
 * Its type parameters mirror the router's, so a router release that changes
 * them needs a matching change here.
 */
export function createRootRoute<
  TRegister = Register,
  TSearchValidator = undefined,
  TRouterContext = {},
  TRouteContextFn = AnyContext,
  TBeforeLoadFn = AnyContext,
  TLoaderDeps extends Record<string, any> = {},
  TLoaderFn = undefined,
  TSSR = unknown,
  const TServerMiddlewares = unknown,
  THandlers = undefined,
>(
  options?: SessionRootRouteOptions<
    TRegister,
    TSearchValidator,
    TRouterContext,
    TRouteContextFn,
    TBeforeLoadFn,
    TLoaderDeps,
    TLoaderFn,
    TSSR,
    TServerMiddlewares,
    THandlers
  >,
): RootRoute<
  TRegister,
  TSearchValidator,
  TRouterContext,
  WithSession<TRouteContextFn>,
  TBeforeLoadFn,
  TLoaderDeps,
  TLoaderFn,
  unknown,
  unknown,
  TSSR,
  TServerMiddlewares,
  THandlers
> {
  const beforeLoad = options?.beforeLoad as AnyBeforeLoad | undefined;
  return createRouterRootRoute({
    ...options,
    beforeLoad: async (args: { context: object }) => {
      const session = await navigationSession();
      const own = await beforeLoad?.({
        ...args,
        context: { ...args.context, session },
      });
      // Last, so a `session` key of the app's own cannot shadow the user.
      return { ...(own as object | undefined), session };
    },
  } as never) as never;
}

/**
 * `createRootRouteWithContext` from `@tanstack/react-router`, for an app that
 * passes the router a typed context, with the session added as
 * `createRootRoute` does.
 */
export function createRootRouteWithContext<TRouterContext extends {}>() {
  return <
    TRegister = Register,
    TRouteContextFn = AnyContext,
    TBeforeLoadFn = AnyContext,
    TSearchValidator = undefined,
    TLoaderDeps extends Record<string, any> = {},
    TLoaderFn = undefined,
    TSSR = unknown,
    TServerMiddlewares = unknown,
  >(
    options?: SessionRootRouteOptions<
      TRegister,
      TSearchValidator,
      TRouterContext,
      TRouteContextFn,
      TBeforeLoadFn,
      TLoaderDeps,
      TLoaderFn,
      TSSR,
      TServerMiddlewares,
      undefined
    >,
  ) =>
    createRootRoute<
      TRegister,
      TSearchValidator,
      TRouterContext,
      TRouteContextFn,
      TBeforeLoadFn,
      TLoaderDeps,
      TLoaderFn,
      TSSR,
      TServerMiddlewares
    >(options);
}

/**
 * The session from a route's context, or a clear error where the root route
 * did not come from this file's `createRootRoute` — instead of reading every
 * visitor as signed out.
 */
export function sessionFromContext(
  context: unknown,
): SerializedSessionUser | null {
  if (
    typeof context !== "object" ||
    context === null ||
    !("session" in context)
  ) {
    throw new Error(
      "No session in router context: create the root route with `createRootRoute` from `@fransek/start/auth` instead of `@tanstack/react-router`.",
    );
  }
  return context.session as SerializedSessionUser | null;
}
