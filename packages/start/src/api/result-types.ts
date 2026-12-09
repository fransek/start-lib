import type { AppError } from "../error/error";
import type { ErrorResponse, ErrorType } from "../error/types";

// TypeScript infers `TData` in `Result<TData, E>` from both branches, and the
// failure branch, `[E, null]`, offers `null`: a parameter typed that way turns
// every success into `T | null`. These read each side from its own branch.

/** The success value of a `Result`, read from its success branch only. */
export type OkOf<TResult> = TResult extends readonly [null, infer TData]
  ? TData
  : never;

/** The error type of a `Result` whose failure is an `AppError`. */
export type AppErrorTypeOf<TResult> = TResult extends readonly [
  AppError<infer TError>,
  null,
]
  ? TError
  : never;

/** The error type of a `Result` whose failure is an `ErrorResponse`. */
export type ResponseErrorTypeOf<TResult> = TResult extends readonly [
  ErrorResponse<infer TError>,
  null,
]
  ? TError
  : never;

/** Any `Result` whose failure is an `AppError`. */
export type AnyAppResult =
  | readonly [null, unknown]
  | readonly [AppError<ErrorType>, null];

/** Any `Result` whose failure is an `ErrorResponse`, as a loader returns. */
export type AnyLoaderResult =
  | readonly [null, unknown]
  | readonly [ErrorResponse<ErrorType>, null];
