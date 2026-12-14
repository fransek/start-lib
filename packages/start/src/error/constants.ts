import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { LogLevel } from "../log/log";
import type { ErrorSeverity, ErrorType } from "./types";

/**
 * Picks the level an error is logged at, and is sent to analytics for
 * filtering. Exposed as `AppError.Severity`.
 */
export const ERROR_SEVERITY = {
  /** Noteworthy, but not a problem. */
  INFO: "INFO",
  /** A problem that did not fail anything. */
  WARNING: "WARNING",
  /** Partial failure or degraded functionality. */
  ERROR: "ERROR",
  /** Complete failure of a system. */
  CRITICAL: "CRITICAL",
} as const;

/** `CRITICAL` keeps its distinction in the entry's `error.severity`. */
export const ERROR_SEVERITY_LOG_LEVEL = {
  INFO: "info",
  WARNING: "warn",
  ERROR: "error",
  CRITICAL: "error",
} as const satisfies Record<ErrorSeverity, LogLevel>;

/**
 * An error's stable, public identity: it decides the HTTP status and, for the
 * types with one, the default user-facing message, and callers branch on it
 * with `error.isType(...)`.
 * Exposed as `AppError.Type`.
 */
export const ERROR_TYPE = {
  NETWORK: "NETWORK",
  TIMEOUT: "TIMEOUT",
  AUTH: "AUTH",
  FORBIDDEN: "FORBIDDEN",
  VALIDATION: "VALIDATION",
  SERVICE: "SERVICE",
  TECHNICAL: "TECHNICAL",
  DATABASE: "DATABASE",
  EXTERNAL: "EXTERNAL",
  NOT_FOUND: "NOT_FOUND",
  CLIENT: "CLIENT",
  UNKNOWN: "UNKNOWN",
  UNPROCESSABLE_ENTITY: "UNPROCESSABLE_ENTITY",
  PAYLOAD_TOO_LARGE: "PAYLOAD_TOO_LARGE",
  RATE_LIMITED: "RATE_LIMITED",
  CONFLICT: "CONFLICT",
  UNAVAILABLE: "UNAVAILABLE",
} as const;

/**
 * Exhaustive by construction: a type without a status here is a type error.
 * Read it through `mapErrorTypeToStatus` / `mapStatusToErrorType`.
 */
export const ERROR_TYPE_STATUS_CODE_MAP = {
  VALIDATION: 400,
  CLIENT: 400,
  AUTH: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413,
  UNPROCESSABLE_ENTITY: 422,
  RATE_LIMITED: 429,
  SERVICE: 500,
  TECHNICAL: 500,
  UNKNOWN: 500,
  DATABASE: 500,
  EXTERNAL: 502,
  // Before `NETWORK`, so a bare 503 from in front of the app reads as the
  // outage it is rather than as the visitor's connection.
  UNAVAILABLE: 503,
  NETWORK: 503,
  TIMEOUT: 504,
} as const satisfies Record<ErrorType, ContentfulStatusCode>;

/**
 * The severity an error of each type gets unless its call site passes one.
 * Per type rather than per status class: `CLIENT` shares 400 with `VALIDATION`
 * but means a response the client could not read, which is the app's bug, and
 * `NETWORK` is most often the visitor's own connection dropping.
 */
export const ERROR_TYPE_DEFAULT_SEVERITY = {
  VALIDATION: ERROR_SEVERITY.WARNING,
  AUTH: ERROR_SEVERITY.WARNING,
  FORBIDDEN: ERROR_SEVERITY.WARNING,
  NOT_FOUND: ERROR_SEVERITY.WARNING,
  PAYLOAD_TOO_LARGE: ERROR_SEVERITY.WARNING,
  UNPROCESSABLE_ENTITY: ERROR_SEVERITY.WARNING,
  RATE_LIMITED: ERROR_SEVERITY.WARNING,
  CONFLICT: ERROR_SEVERITY.WARNING,
  NETWORK: ERROR_SEVERITY.WARNING,
  CLIENT: ERROR_SEVERITY.ERROR,
  SERVICE: ERROR_SEVERITY.ERROR,
  TECHNICAL: ERROR_SEVERITY.ERROR,
  UNKNOWN: ERROR_SEVERITY.ERROR,
  DATABASE: ERROR_SEVERITY.ERROR,
  EXTERNAL: ERROR_SEVERITY.ERROR,
  TIMEOUT: ERROR_SEVERITY.ERROR,
  UNAVAILABLE: ERROR_SEVERITY.ERROR,
} as const satisfies Record<ErrorType, ErrorSeverity>;

/**
 * Whether an error of each type is sent to analytics unless its call site says
 * otherwise. Off for the types a caller causes by asking for something it may
 * not have: a signed-out visitor, a typo in a form, a stale link, a name
 * someone else took first. Those are the app working, and each one an
 * exception in PostHog would bury the ones that are not. They are still
 * logged, and the `api_request` event still carries their status. `NETWORK`
 * stays on although it is mostly the visitor's own connection, because it is
 * also how an outage in front of the app shows up.
 */
export const ERROR_TYPE_DEFAULT_CAPTURE = {
  VALIDATION: false,
  AUTH: false,
  FORBIDDEN: false,
  NOT_FOUND: false,
  PAYLOAD_TOO_LARGE: false,
  UNPROCESSABLE_ENTITY: false,
  RATE_LIMITED: false,
  CONFLICT: false,
  NETWORK: true,
  CLIENT: true,
  SERVICE: true,
  TECHNICAL: true,
  UNKNOWN: true,
  DATABASE: true,
  EXTERNAL: true,
  TIMEOUT: true,
  UNAVAILABLE: true,
} as const satisfies Record<ErrorType, boolean>;
