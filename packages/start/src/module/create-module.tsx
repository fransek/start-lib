import { useRouter, useRouterState } from "@tanstack/react-router";
import type { Result } from "evercatch";
import type React from "react";
import { Suspense, useDeferredValue, useEffect, useState } from "react";
import type { Awaitable, LoaderResult } from "../api/loader-data";
import { toLoaderResult } from "../api/loader-data";
import { cachePromises } from "../cache/cache";
import type { AppError } from "../error/error";
import { ModuleContextProvider } from "./context";
import type { ErrorBoundaryProps } from "./error-boundary";
import { ErrorBoundary } from "./error-boundary";
import Loading from "./loading";
import type { ModuleProps } from "./types";

type ModuleComponent<TProps> = ((props: TProps) => React.ReactElement) & {
  displayName: string;
  fallback: React.ReactNode;
};

/**
 * The pending and error UI the module shell renders around the component. Given
 * to `createModule` these are the module's defaults; both are also props, so one
 * placement can override what the module chose.
 */
export interface ModuleConfig {
  /**
   * Shown while the module is suspended. Default: a spinner. Exposed as
   * `Module.fallback`, so a route's `pendingComponent` can show the same.
   */
  fallback?: React.ReactNode;
  /** Shown when the module throws during render. Default: the localized card. */
  errorFallback?: ErrorBoundaryProps["fallback"];
}

/** `ModuleConfig` for a module that owns a loader. */
export interface ModuleConfigWithLoader<
  TArgs extends unknown[],
  TData,
> extends ModuleConfig {
  /**
   * The module's API client function for its initial data. Exposed as
   * `Module.loader`, for the route's loader to call, resolving to a
   * `LoaderResult` the router can carry from the server to the browser. The
   * shell's retry reloads the route rather than calling this, because only the
   * route knows the arguments.
   */
  loader: (...args: TArgs) => Promise<Result<TData, AppError>>;
  /**
   * Caches the loader in the browser, so `Module.loader` hands back the promise
   * it already has — per arguments, for `maxAge` ms — and a page returned to
   * renders without waiting. Omitted, every call loads.
   */
  cache?: ModuleCache<TArgs>;
}

export interface ModuleCache<TArgs extends unknown[] = never[]> {
  maxAge: number;
  /**
   * What the data is about, as the app's own tag strings: fixed, or worked out
   * from the loader's arguments to name the one user or scope it is for. A
   * write elsewhere calls `invalidateTags` with what it changed, and an entry
   * sharing a tag is dropped — so list every subject the data shows, not only
   * its main one.
   */
  tags?: readonly string[] | ((...args: TArgs) => readonly string[]);
}

// A loader resolves to a `Result`, and its failures stay values. Caching one
// would hand the shell's retry the same failure back.
const isFailure = (value: unknown) => Array.isArray(value) && value[0] != null;

// What the component is handed while a retry waits for the router. It never
// settles, so whatever reads the data suspends where it reads it, as it did on
// the first load.
const awaitingRetry = new Promise<never>(() => {});

/** A retry the shell has asked the router for. */
interface Retry {
  /** The `data` it replaces; anything else arriving means the router answered. */
  from: unknown;
  /** The router's `invalidate` has resolved. */
  settled: boolean;
  /** The router went idle and no new data came: the retry is over. */
  done: boolean;
}

/**
 * Wraps a component in a module shell (error boundary, context, suspense) and
 * exposes the config's loader as `Module.loader`. A module created without one
 * has no `loader` property, so reaching for it is a type error.
 *
 * A page starts the loader and passes the promise down un-awaited, so the
 * module suspends on its own while the rest of the page renders. The shell's
 * retry reloads the route, so the page writes the loader call once:
 *
 * @example
 * // src/modules/todos/todos.tsx
 * export default createModule(Todos, { loader: client.getTodos });
 *
 * // src/routes/$locale/index.tsx
 * loader: () => ({ todos: Todos.loader() }),
 * // …
 * <Todos data={todos} />
 */
export function createModule<
  TProps extends ModuleProps<React.ElementType> & {
    data: Awaitable<LoaderResult<TData>>;
  },
  TArgs extends unknown[],
  TData,
>(
  Component: React.ComponentType<TProps>,
  config: ModuleConfigWithLoader<TArgs, TData>,
): ModuleComponent<TProps & ModuleConfig> & {
  loader: (...args: TArgs) => Promise<LoaderResult<TData>>;
};
/** No loader, so the module has no `loader` property. */
export function createModule<TProps extends ModuleProps<React.ElementType>>(
  Component: React.ComponentType<TProps>,
  config?: ModuleConfig,
): ModuleComponent<TProps & ModuleConfig>;
export function createModule<
  TProps extends ModuleProps<React.ElementType> & {
    data?: Awaitable<LoaderResult<TData>>;
  },
  TData,
>(
  Component: React.ComponentType<TProps>,
  config: ModuleConfig & {
    loader?: (...args: never[]) => Promise<Result<TData, AppError>>;
    cache?: ModuleCache;
  } = {},
) {
  const {
    loader: clientLoader,
    cache,
    fallback: defaultFallback = <Loading />,
    errorFallback: defaultErrorFallback,
  } = config;

  const uncachedLoader =
    clientLoader &&
    ((...args: never[]) => clientLoader(...args).then(toLoaderResult));
  const loader =
    uncachedLoader && cache
      ? cachePromises(uncachedLoader, {
          ...cache,
          shouldCache: (value) => !isFailure(value),
        })
      : uncachedLoader;

  function Module(props: TProps & ModuleConfig) {
    const router = useRouter();
    const [retry, setRetry] = useState<Retry | null>(null);
    // A route with a non-blocking loader resolves `invalidate` before the new
    // data is published, so the end of a retry is the router going idle.
    const routerLoading = useRouterState({
      select: (state) =>
        retry !== null &&
        !retry.done &&
        (state.status === "pending" ||
          state.matches.some((match) => match.isFetching)),
    });
    // The router reloads a page returned to in the background, and publishes
    // the new promise outside a transition. Read directly, that suspends the
    // module and swaps the content already on screen for a spinner.
    const deferredData = useDeferredValue(props.data);

    function reload() {
      // Without a loader the failure is not in the data, and clearing the
      // boundary is the whole retry.
      if (!loader) return;

      const attempt: Retry = { from: props.data, settled: false, done: false };
      setRetry(attempt);
      const settle = () =>
        setRetry((current) =>
          current === attempt ? { ...attempt, settled: true } : current,
        );
      // Not filtered to this module's match: data handed down from a parent
      // route's loader would not be reloaded. At a `staleTime` of 0 the router
      // reruns every loader on the page anyway.
      router.invalidate().then(settle, settle);
    }

    const retrying = retry !== null && retry.from === props.data && !retry.done;

    useEffect(() => {
      if (!retrying || !retry.settled || routerLoading) return;

      // A task later, not now: the router clears `isFetching` a few microtasks
      // before it publishes what a background reload loaded. Data that has not
      // arrived by then is not coming — the same data was loaded again, say,
      // and the failure was in rendering it.
      const timer = setTimeout(() =>
        setRetry((current) =>
          current === retry ? { ...retry, done: true } : current,
        ),
      );
      return () => clearTimeout(timer);
    }, [retrying, retry, routerLoading]);

    const data = retrying
      ? awaitingRetry
      : // Deferring the data that answered a retry would render the failed
        // data one more time first, which throws straight back to the card.
        retry?.from === deferredData
        ? props.data
        : deferredData;

    // The shell's own props: modules spread the rest onto an element, so these
    // must not go with them. Defaulted here, so `fallback={null}` still means
    // "nothing".
    const {
      fallback = defaultFallback,
      errorFallback = defaultErrorFallback,
      ...rest
    } = props;
    const componentProps = rest as TProps;

    return (
      <ErrorBoundary
        fallback={errorFallback}
        reload={reload}
        // The route replacing `data` supersedes the failure. Without this the
        // boundary holds its error until unmount, and a route component is not
        // remounted when only its params change — so a module that failed on
        // /en/ kept its error card on /sv/, over correct data.
        resetKeys={[data]}
      >
        <ModuleContextProvider reloadModule={reload}>
          <Suspense fallback={fallback}>
            {"data" in props ? (
              <Component {...componentProps} data={data} />
            ) : (
              <Component {...componentProps} />
            )}
          </Suspense>
        </ModuleContextProvider>
      </ErrorBoundary>
    );
  }

  Module.displayName = `Module(${Component.displayName || Component.name || "Component"})`;

  const Shell: ModuleComponent<TProps & ModuleConfig> = Object.assign(Module, {
    fallback: defaultFallback,
  });

  if (loader) {
    return Object.assign(Shell, { loader });
  }

  return Shell;
}
