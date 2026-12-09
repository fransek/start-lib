import type { Result } from "evercatch";
import type { Context } from "hono";
import type { TypedResponse } from "hono/types";
import type {
  ContentfulStatusCode,
  ContentlessStatusCode,
} from "hono/utils/http-status";
import type { JSONParsed } from "hono/utils/types";
import { ERROR_ID_HEADER } from "../analytics/middleware";
import type { AppError } from "../error/error";
import type { ErrorResponse, ErrorType } from "../error/types";
import { mapErrorTypeToStatus } from "./communication";

// What `c.json` returns; Hono declares it without exporting it.
type JSONRespondReturn<T, TStatus extends ContentfulStatusCode> = Response &
  TypedResponse<JSONParsed<T>, TStatus, "json">;

// Spelled out because the inferred union is too large for TypeScript to write
// into the published declarations.
type ErrorJson<TErrorType extends ErrorType> = JSONRespondReturn<
  ErrorResponse<TErrorType>,
  ReturnType<typeof mapErrorTypeToStatus<TErrorType>>
>;

/**
 * Serializes a service `Result` into a JSON response: a failure becomes the
 * error's public `response()` body under the status its type maps to. Using it
 * — or `textResponse`/`emptyResponse` — on every route is what makes the
 * response union, and so `invokeRPC` on the client, type-safe.
 *
 * @example
 * new Hono().post("/", validatePayload("json", createTodoSchema), async (c) => {
 *   const { title } = c.req.valid("json");
 *   return jsonResponse(c, await createTodo(title), 201);
 * });
 */
export function jsonResponse<
  TData,
  TErrorType extends ErrorType,
  TSuccessStatusCode extends ContentfulStatusCode = 200,
>(
  c: Context,
  result: Result<TData, AppError<TErrorType>>,
  successStatusCode?: TSuccessStatusCode,
): ErrorJson<TErrorType> | JSONRespondReturn<TData, TSuccessStatusCode> {
  const [error, data] = result;
  if (error) {
    c.res.headers.set(ERROR_ID_HEADER, error.id);
    return c.json(error.response(), mapErrorTypeToStatus(error.type));
  }
  return c.json(data, successStatusCode);
}

/**
 * `jsonResponse` for an operation whose success is a plain string: the failure
 * is serialized identically — as JSON, so the client reads every error the same
 * way — but a success becomes a `text/plain` body.
 */
export function textResponse<
  TData extends string,
  TErrorType extends ErrorType,
  TSuccessStatusCode extends ContentfulStatusCode = 200,
>(
  c: Context,
  result: Result<TData, AppError<TErrorType>>,
  successStatusCode?: TSuccessStatusCode,
):
  | ErrorJson<TErrorType>
  | (Response & TypedResponse<TData, TSuccessStatusCode, "text">) {
  const [error, data] = result;
  if (error) {
    c.res.headers.set(ERROR_ID_HEADER, error.id);
    return c.json(error.response(), mapErrorTypeToStatus(error.type));
  }
  return c.text(data, successStatusCode);
}

/**
 * `jsonResponse` for an operation whose success has nothing to report: the
 * failure is serialized identically, but a success becomes a bodyless 204, and
 * `invokeRPC` on the client turns that into `ok(null)` without parsing.
 *
 * The success half is constrained to `void | null` on purpose — a service that
 * still returns a payload is a type error here rather than data dropped in
 * silence.
 */
export function emptyResponse<
  TErrorType extends ErrorType,
  TSuccessStatusCode extends ContentlessStatusCode = 204,
>(
  c: Context,
  result: Result<void | null, AppError<TErrorType>>,
  successStatusCode: TSuccessStatusCode = 204 as TSuccessStatusCode,
):
  | ErrorJson<TErrorType>
  | (Response & TypedResponse<null, TSuccessStatusCode, "body">) {
  const [error] = result;
  if (error) {
    c.res.headers.set(ERROR_ID_HEADER, error.id);
    return c.json(error.response(), mapErrorTypeToStatus(error.type));
  }
  return c.body(null, successStatusCode);
}
