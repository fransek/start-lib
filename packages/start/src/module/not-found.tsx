import type { NotFoundRouteProps } from "@tanstack/react-router";
import { components } from "../app/components";
import { DefaultNotFound } from "./default-not-found";

export type NotFoundProps = NotFoundRouteProps;

/**
 * The router's `defaultNotFoundComponent`, for a path no route matches and a
 * `notFound()` no route handles. The package's page (`DefaultNotFound`) unless
 * the application replaces it in `src/start.components.tsx`. The server
 * answers such a page with a 404 status on its own.
 */
export function NotFound(props: NotFoundProps) {
  // Read at render rather than at import, so the application's file may
  // import from a barrel that leads back here.
  const Component = components.NotFound ?? DefaultNotFound;
  return <Component {...props} />;
}
