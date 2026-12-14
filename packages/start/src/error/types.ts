import type { ClientResponse } from "hono/client";
import type { SuccessStatusCode } from "hono/utils/http-status";
import type {
  ERROR_SEVERITY,
  ERROR_TYPE,
  ERROR_TYPE_STATUS_CODE_MAP,
} from "./constants";

/** Everything an `AppError` accepts beyond its message and type. */
export type AppErrorOptions = ErrorOptions & {
  /**
   * What was being attempted, such as `"Signing in"`. It goes to the logs and
   * analytics and is never shown to a user, so keep it a fixed English string:
   * a translated one would file the same failure under a different name per
   * visitor language.
   */
  operation?: string;
  /** Default: the type's entry in `ERROR_TYPE_DEFAULT_SEVERITY`. */
  severity?: ErrorSeverity;
  /** Overrides the localized default for the error's type. */
  displayMessage?: string;
  validationErrors?: ValidationError[];
  context?: object;
  disableLogging?: boolean;
  /**
   * Whether to send it to analytics. Default: the type's entry in
   * `ERROR_TYPE_DEFAULT_CAPTURE`, so an expected failure is only logged.
   */
  capture?: boolean;
  /** Only for the distinct-id lookup's own errors. See `analytics/cookie`. */
  disableDistinctId?: boolean;
  /** Correlates the report a user sees with the logs. */
  requestId?: string;
  /** Defaults to a fresh UUID. Set to adopt an id reported elsewhere. */
  id?: string;
};

export type ErrorSeverity =
  (typeof ERROR_SEVERITY)[keyof typeof ERROR_SEVERITY];
export type ErrorType = (typeof ERROR_TYPE)[keyof typeof ERROR_TYPE];
export type ErrorStatusCode = (typeof ERROR_TYPE_STATUS_CODE_MAP)[ErrorType];

export type ErrorTypeDisplayMessageMap = {
  default: string;
} & Partial<Record<ErrorType, string>>;

/** `path` is the dotted path to the field, which forms match on. */
export type ValidationError = {
  path: string;
  message: string;
};

/**
 * The JSON body of a failed API response. Deliberately narrower than
 * `AppError` — internal context never crosses the wire.
 */
export type ErrorResponse<T extends ErrorType = ErrorType> = {
  message: string;
  type: T;
  validationErrors?: ValidationError[];
  requestId?: string;
  id: string;
};

/** The response formats supported by the client. */
export type SupportedResponseFormat = "json" | "text" | "body";

/**
 * The shape of every response `invokeRPC` can read: JSON from
 * `response.json`, text from `response.text`, a bodyless success from
 * `response.empty`. Deliberately not widened to hono's `ResponseFormat` — that
 * is `string`, which would let an `html` or `redirect` route reach `invokeRPC`
 * and fail at runtime instead of at compile time.
 */
export type ApiResponse =
  | ClientResponse<unknown, SuccessStatusCode, SupportedResponseFormat>
  | ClientResponse<ErrorResponse, ErrorStatusCode, "json">;

/** The data returned by the successful responses in a response union. */
export type SuccessData<TRes> =
  TRes extends ClientResponse<
    infer TData,
    SuccessStatusCode,
    SupportedResponseFormat
  >
    ? TData
    : never;
