import type { ComponentType } from "react";
import appComponents from "virtual:@fransek/start/components";
import type { LinkEmailProps } from "../email/link-email";
import type { AppErrorComponentProps } from "../module/app-error-component";
import type { ErrorReferenceProps } from "../module/error-reference";
import type { LoadingProps } from "../module/loading";
import type { NotFoundProps } from "../module/not-found";

/**
 * The package's own React components an application can replace. Each one
 * named is rendered everywhere the package would render its own.
 */
export interface Components {
  /** The fallback of `Suspense` and every module, and the router's pending view. */
  Loading?: ComponentType<LoadingProps>;
  /** The card `ErrorBoundary`, every module and `ErrorComponent` show. */
  AppErrorComponent?: ComponentType<AppErrorComponentProps>;
  /** The id to quote, on the error card and in `toast.error`. */
  ErrorReference?: ComponentType<ErrorReferenceProps>;
  /** The router's not-found page. */
  NotFound?: ComponentType<NotFoundProps>;
  /** The layout of the auth emails. */
  LinkEmail?: ComponentType<LinkEmailProps>;
}

/**
 * Types the application's `src/start.components.tsx`, its default export. A
 * replacement may wrap the package's own (`DefaultLoading` and so on), but
 * must not import the component it replaces, which would render itself.
 *
 * @example
 * export default defineComponents({ Loading: MyLoading });
 */
export function defineComponents(components: Components): Components {
  return components;
}

/** The application's replacements, as the Vite plugin resolves them. */
export const components = appComponents as Components;
