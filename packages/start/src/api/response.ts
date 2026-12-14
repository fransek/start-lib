import type { Context } from "hono";
import type { TypedResponse } from "hono/types";
import type {
  ContentfulStatusCode,
  ContentlessStatusCode,
} from "hono/utils/http-status";
import type { JSONParsed } from "hono/utils/types";
import type { AppError } from "../error/error";
import type { ErrorResponse, ErrorType } from "../error/types";
import { mapErrorTypeToStatus } from "./communication";
import { ERROR_ID_HEADER } from "./headers";
import type { AnyAppResult, AppErrorTypeOf, OkOf } from "./result-types";

// What `c.json` returns; Hono declares it without exporting it.
type JSONRespondReturn<T, TStatus extends ContentfulStatusCode> = Response &
  TypedResponse<JSONParsed<T>, TStatus, "json">;

// Spelled out because the inferred union is too large for TypeScript to write
// into the published declarations.
type ErrorJson<TErrorType extends ErrorType> = JSONRespondReturn<
  ErrorResponse<TErrorType>,
  ReturnType<typeof mapErrorTypeToStatus<TErrorType>>
>;

// A `Result.ok(...)` or `Result.err(...)` passed straight in has only one
// branch. The other would be a response typed with `never`, and a status of
// `never` counts as a success to the client.
type WithSuccess<TResult, TSuccess> = [OkOf<TResult>] extends [never]
  ? never
  : TSuccess;
type WithError<TResult> = [AppErrorTypeOf<TResult>] extends [never]
  ? never
  : ErrorJson<AppErrorTypeOf<TResult>>;

function errorJson<TResult extends AnyAppResult>(
  c: Context,
  error: AppError,
): WithError<TResult> {
  c.res.headers.set(ERROR_ID_HEADER, error.id);
  return c.json(
    error.response(),
    mapErrorTypeToStatus(error.type),
  ) as unknown as WithError<TResult>;
}

/**
 * Serializes service `Result`s into responses. Answering every route through
 * one of these is what makes the response union, and so `invokeRPC` on the
 * client, type-safe. A failure always becomes the error's public `response()`
 * body as JSON under the status its type maps to, whichever helper is used.
 *
 * @example
 * new Hono().post("/", validatePayload("json", createTodoSchema), async (c) => {
 *   const { title } = c.req.valid("json");
 *   return response.json(c, await createTodo(title), 201);
 * });
 */
export const response = {
  /** A success becomes the data as JSON. */
  json<
    TResult extends AnyAppResult,
    TSuccessStatusCode extends ContentfulStatusCode = 200,
  >(
    c: Context,
    result: TResult,
    successStatusCode?: TSuccessStatusCode,
  ):
    | WithError<TResult>
    | WithSuccess<
        TResult,
        JSONRespondReturn<OkOf<TResult>, TSuccessStatusCode>
      > {
    const [error, data] = result;
    if (error) return errorJson<TResult>(c, error);
    return c.json(data, successStatusCode) as WithSuccess<
      TResult,
      JSONRespondReturn<OkOf<TResult>, TSuccessStatusCode>
    >;
  },

  /**
   * For an operation whose success is a plain string: a success becomes a
   * `text/plain` body, while a failure stays JSON so the client reads every
   * error the same way.
   */
  text<
    TResult extends
      readonly [null, string] | readonly [AppError<ErrorType>, null],
    TSuccessStatusCode extends ContentfulStatusCode = 200,
  >(
    c: Context,
    result: TResult,
    successStatusCode?: TSuccessStatusCode,
  ):
    | WithError<TResult>
    | WithSuccess<
        TResult,
        Response & TypedResponse<OkOf<TResult>, TSuccessStatusCode, "text">
      > {
    const [error, data] = result;
    if (error) return errorJson<TResult>(c, error);
    return c.text(data, successStatusCode) as WithSuccess<
      TResult,
      Response & TypedResponse<OkOf<TResult>, TSuccessStatusCode, "text">
    >;
  },

  /**
   * For an operation whose success has nothing to report: a success becomes a
   * bodyless 204, which `invokeRPC` on the client turns into `ok(null)`
   * without parsing.
   *
   * The success half is constrained to `void | null` on purpose — a service
   * that still returns a payload is a type error here rather than data dropped
   * in silence.
   */
  empty<
    TResult extends
      readonly [null, void | null] | readonly [AppError<ErrorType>, null],
    TSuccessStatusCode extends ContentlessStatusCode = 204,
  >(
    c: Context,
    result: TResult,
    successStatusCode: TSuccessStatusCode = 204 as TSuccessStatusCode,
  ):
    | WithError<TResult>
    | WithSuccess<
        TResult,
        Response & TypedResponse<null, TSuccessStatusCode, "body">
      > {
    const [error] = result;
    if (error) return errorJson<TResult>(c, error);
    return c.body(null, successStatusCode) as WithSuccess<
      TResult,
      Response & TypedResponse<null, TSuccessStatusCode, "body">
    >;
  },
};
