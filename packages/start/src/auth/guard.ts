import type { ParsedLocation } from "@tanstack/react-router";
import type { SessionUser } from "./session";

export interface SessionGuardContext {
  context: {
    session: SessionUser | null;
  };
  location: Pick<ParsedLocation, "href">;
}

interface RequireSignedInOptions<TContext extends SessionGuardContext> {
  signIn: (returnTo: string, context: TContext) => unknown;
}

interface RedirectSignedInOptions<TContext extends SessionGuardContext> {
  home: (context: TContext) => unknown;
}

/**
 * A `beforeLoad` guard for pages only a signed-in visitor may open.
 *
 * The returned context narrows `session` for the route and its children.
 */
export function requireSignedIn(
  options: RequireSignedInOptions<SessionGuardContext>,
): (context: SessionGuardContext) => { session: SessionUser };
export function requireSignedIn<TContext extends SessionGuardContext>(
  context: TContext,
  options: RequireSignedInOptions<TContext>,
): { session: SessionUser };
export function requireSignedIn<TContext extends SessionGuardContext>(
  contextOrOptions: TContext | RequireSignedInOptions<TContext>,
  options?: RequireSignedInOptions<TContext>,
) {
  if (options === undefined) {
    return (context: TContext) =>
      requireSignedIn(
        context,
        contextOrOptions as RequireSignedInOptions<TContext>,
      );
  }

  const context = contextOrOptions as TContext;
  if (!context.context.session) {
    throw options.signIn(context.location.href, context);
  }
  return { session: context.context.session };
}

/**
 * A `beforeLoad` guard for pages only a signed-out visitor may open.
 */
export function redirectSignedIn(
  options: RedirectSignedInOptions<SessionGuardContext>,
): (context: SessionGuardContext) => void;
export function redirectSignedIn<TContext extends SessionGuardContext>(
  context: TContext,
  options: RedirectSignedInOptions<TContext>,
): void;
export function redirectSignedIn<TContext extends SessionGuardContext>(
  contextOrOptions: TContext | RedirectSignedInOptions<TContext>,
  options?: RedirectSignedInOptions<TContext>,
) {
  if (options === undefined) {
    return (context: TContext) =>
      redirectSignedIn(
        context,
        contextOrOptions as RedirectSignedInOptions<TContext>,
      );
  }

  const context = contextOrOptions as TContext;
  if (context.context.session) throw options.home(context);
}
