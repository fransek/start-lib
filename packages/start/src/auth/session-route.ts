import type {
  BuildLocationFn,
  NavigateFn,
  ParsedLocation,
} from "@tanstack/react-router";
import { navigationSession } from "./loader";
import type { SessionUser } from "./session";

/** What `sessionRoute` adds to the context of every route. */
export interface SessionContext {
  /** The signed-in user, or `null`. */
  session: SessionUser | null;
}

/**
 * What the root route's `beforeLoad` is called with. Spelled out rather than
 * taken from the router's own options type, whose `matches` refers to the
 * registered route tree: the root route would then depend on its own type.
 */
export interface RootBeforeLoadOptions<TRouterContext extends object = object> {
  context: TRouterContext;
  location: ParsedLocation;
  params: object;
  cause: "preload" | "enter" | "stay";
  preload: boolean;
  abortController: AbortController;
  buildLocation: BuildLocationFn;
  /** @deprecated Throw `redirect()` instead, as the router says. */
  navigate: NavigateFn;
}

/**
 * The root route's `beforeLoad`, resolving the session into router context —
 * where `useSession`, `requireSignedIn` and `redirectSignedIn` read it — and
 * then running the app's own `beforeLoad`, if it has one, with the session
 * already in its context. Spread it into the root route:
 *
 * ```ts
 * export const Route = createRootRoute({
 *   ...sessionRoute(() => ({ origin: getOrigin() })),
 * });
 * ```
 *
 * The app's `beforeLoad` goes through here rather than beside it because a
 * route has one `beforeLoad`: a second one written after the spread would
 * replace this one, and every session read would then fail.
 *
 * In the browser a navigation does not wait for the session unless it has
 * just changed; see `navigationSession`.
 */
export function sessionRoute<
  TContext extends object | void = void,
  TRouterContext extends object = object,
>(
  beforeLoad?: (
    options: RootBeforeLoadOptions<TRouterContext & SessionContext>,
  ) => TContext | Promise<TContext>,
) {
  return {
    beforeLoad: async (
      options: RootBeforeLoadOptions<TRouterContext>,
    ): Promise<Omit<Exclude<TContext, void>, "session"> & SessionContext> => {
      const session = await navigationSession();
      const own = await beforeLoad?.({
        ...options,
        context: { ...options.context, session },
      });
      // Last, so an app's own `session` key cannot shadow the guards' source.
      return { ...(own as Exclude<TContext, void>), session };
    },
  };
}

/**
 * The session from a route's context, or a clear error where the root route
 * was not set up with `sessionRoute` — instead of reading every visitor as
 * signed out.
 */
export function sessionFromContext(context: unknown): SessionUser | null {
  if (
    typeof context !== "object" ||
    context === null ||
    !("session" in context)
  ) {
    throw new Error(
      "No session in router context: spread `sessionRoute()` into the root route, and pass it the root's own `beforeLoad` rather than writing one beside it.",
    );
  }
  return context.session as SessionUser | null;
}
