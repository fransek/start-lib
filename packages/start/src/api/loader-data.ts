import type { Inferable, InferOk } from "evercatch";
import { Result } from "evercatch";
import type { ReactPromise } from "react";
import { use, useMemo } from "react";
import { AppError } from "../error/error";
import type { ErrorResponse, ErrorType } from "../error/types";
import { fulfilled, mapTracked, track } from "../utils/promises";
import type {
  AnyAppResult,
  AnyLoaderResult,
  AppErrorTypeOf,
  OkOf,
  ResponseErrorTypeOf,
} from "./result-types";

/** A value that may already be resolved, or still be a promise for it. */
export type Awaitable<T> = T | Promise<T>;

function isThenable<T>(value: Awaitable<T>): value is Promise<T> {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as PromiseLike<T>).then === "function"
  );
}

function parseLoaderResult<TData, TError extends ErrorType>(
  result: Result<TData, ErrorResponse<TError>>,
) {
  const [error, data] = result;
  if (error) {
    return Result.err(
      AppError.parseResponse("Loader error", error, {
        description: "Unwrapping loader data",
      }),
    );
  }
  return Result.ok(data);
}

/**
 * Unwraps a loader `Result` for rendering: a promise suspends via `use`, a
 * settled result is read directly, so the same call works whether the route
 * awaited its loader or streamed it in.
 *
 * The failure stays a value, rebuilt into the `AppError` it describes, so the
 * module decides what it looks like. Use `useDataOrThrow` where the boundary is
 * the right answer for every failure.
 *
 * @example
 * const [error, data] = useData(props.data)
 * if (error) {
 *   return <Empty message={error.displayMessage} />
 * }
 */
export function useData<TSource extends AnyLoaderResult>(
  dataSource: Awaitable<TSource>,
): Result<OkOf<TSource>, AppError<ResponseErrorTypeOf<TSource>>> {
  // `use` is the one hook that may be called conditionally.
  const result = isThenable(dataSource) ? use(dataSource) : dataSource;

  // Memoized so the same failure is the same `AppError` across renders: a
  // module that handles it rather than throwing keeps rendering, and a new
  // object each time would be a new dependency for everything downstream.
  return useMemo(
    () =>
      parseLoaderResult(result) as Result<
        OkOf<TSource>,
        AppError<ResponseErrorTypeOf<TSource>>
      >,
    [result],
  );
}

/**
 * `useData`, but throws a failed result for the module's error boundary — the
 * right default for data the module cannot render without. The failure is part
 * of the loader data, so recovering means re-running the loader, which is what
 * the shell's retry does.
 */
export function useDataOrThrow<TSource extends AnyLoaderResult>(
  dataSource: Awaitable<TSource>,
): OkOf<TSource> {
  const [error, data] = useData(dataSource);

  if (error) {
    throw error;
  }

  return data;
}

/**
 * A loader's `Result` as the router may hold it: the failure is the error's
 * public `response()`, because loader data crosses from the server to the
 * browser during SSR, and an `AppError` would arrive as a plain `Error` with
 * its type and id gone. `useData` rebuilds the `AppError`.
 */
export type LoaderResult<TData, TError extends ErrorType = ErrorType> = Result<
  TData,
  ErrorResponse<TError>
>;

/** A loader's `Result` with its failure made safe for the router to hold. */
export function toLoaderResult<TResult extends AnyAppResult>(
  result: TResult,
): LoaderResult<OkOf<TResult>, AppErrorTypeOf<TResult>> {
  const [error, data] = result;
  if (error) {
    return Result.err(
      error.response() as ErrorResponse<AppErrorTypeOf<TResult>>,
    );
  }
  return Result.ok(data as OkOf<TResult>);
}

/**
 * What a route may hand a module whose loader is `T`, an API client function:
 * its result, or the promise for it. Awaiting blocks the route on the data;
 * passing the promise through lets the module suspend while the rest of the
 * page renders.
 */
export type LoaderData<T extends Inferable> = Awaitable<
  LoaderResult<InferOk<T>>
>;

// A rest parameter cannot be a readonly tuple, and evercatch's `Result` tuples
// are. Mapping over the union keeps each branch a separate tuple, which is what
// lets `data` narrow once `error` is checked.
type Writable<T> = { -readonly [K in keyof T]: T[K] };

/**
 * The loader's result, parsed back into an `AppError` on the error side, then
 * handed to `fn` as a tracked promise: a store seeded from a loader that has
 * already settled is ready in the same render instead of suspending for a
 * tick. Returns a new promise on every call, so create it once — alongside the
 * store — not during render.
 *
 * A throw from `fn` rejects the promise, which `use` hands to the boundary.
 */
export function mapLoaderData<TSource extends AnyLoaderResult, TReturn>(
  source: Awaitable<TSource>,
  fn: (
    ...result: Writable<
      Result<OkOf<TSource>, AppError<ResponseErrorTypeOf<TSource>>>
    >
  ) => TReturn,
): ReactPromise<TReturn> {
  const tracked = isThenable(source) ? track(source) : fulfilled(source);
  // `Tracked` keeps its fields optional so `track` can fill them in place;
  // `track`, `fulfilled` and `rejected` only ever set them in the combinations
  // `ReactPromise` describes.
  return mapTracked(tracked, (result) =>
    fn(
      ...(parseLoaderResult(result) as Writable<
        Result<OkOf<TSource>, AppError<ResponseErrorTypeOf<TSource>>>
      >),
    ),
  ) as ReactPromise<TReturn>;
}
