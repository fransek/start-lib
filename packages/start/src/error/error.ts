import { captureAppError } from "../analytics/utils";
import { getRequestId } from "../api/utils";
import { translations } from "../app/translations";
import { getTranslation } from "../i18n/translation";
import { log } from "../log/log";
import {
  ERROR_SEVERITY,
  ERROR_SEVERITY_LOG_LEVEL,
  ERROR_TYPE,
  ERROR_TYPE_DEFAULT_CAPTURE,
  ERROR_TYPE_DEFAULT_SEVERITY,
} from "./constants";
import type {
  AppErrorOptions,
  ErrorResponse,
  ErrorSeverity,
  ErrorType,
  ErrorTypeDisplayMessageMap,
  ErrorTypeMap,
  ValidationError,
} from "./types";

/**
 * An `Error` plus the metadata needed to report, display and serialize it.
 *
 * Constructing one logs it and, for the types where a failure is the app's
 * rather than the caller's, sends it to analytics — there is no separate
 * reporting step. `disableLogging` and `capture` change each half.
 *
 * @example
 * throw new AppError('User lookup failed', AppError.Type.DATABASE, {
 *   description: 'Loading the profile page',
 *   context: { userId },
 * })
 */
export class AppError<T extends ErrorType = ErrorType> extends Error {
  public readonly name: "AppError";
  /** What was being attempted when this failed. */
  public readonly description?: string;
  public readonly severity: ErrorSeverity;
  public readonly type: T;
  public readonly validationErrors?: ValidationError[];
  public readonly context?: object;
  /** Correlates the report a user sees with the logs. */
  public readonly id: string;
  public readonly requestId?: string;
  /** Localized, safe to show a user. */
  public readonly displayMessage: string;

  public static readonly Severity = ERROR_SEVERITY;
  // Annotated so the declaration keeps naming `ErrorType`, which takes in the
  // application's own types, instead of the built-in ones it had at build.
  public static readonly Type: ErrorTypeMap = ERROR_TYPE;

  /** @param message - Internal message, for logs. Not shown to users. */
  constructor(message: string, type: T, options: AppErrorOptions = {}) {
    super(message, options);
    this.name = "AppError";
    this.type = type;
    this.description = options.description;
    this.severity = options.severity || ERROR_TYPE_DEFAULT_SEVERITY[type];
    this.displayMessage =
      options.displayMessage || AppError.getDisplayMessage(type);
    this.validationErrors = options.validationErrors;
    this.context = options.context;
    this.id = options.id || crypto.randomUUID();
    this.requestId = options.requestId || getRequestId();

    if (!options.disableLogging) {
      this.log();
    }
    if (options.capture ?? ERROR_TYPE_DEFAULT_CAPTURE[type]) {
      captureAppError(this, options.disableDistinctId);
    }
  }

  private log() {
    log[ERROR_SEVERITY_LOG_LEVEL[this.severity]](this.message, {
      error: {
        id: this.id,
        type: this.type,
        severity: this.severity,
        description: this.description,
        context: this.context,
        stack: this.stack,
        cause: this.cause,
      },
    });
  }

  public getValidationErrorByPath(path: string): string | undefined {
    return this.validationErrors?.find((error) => error.path === path)?.message;
  }

  /** Narrows the instance, so the branch handling it keeps the narrower type. */
  public isType<TErrorType extends ErrorType>(
    type: TErrorType,
  ): this is AppError<TErrorType> {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
    return (this.type as ErrorType) === type;
  }

  /** The public view, safe to send to a client. Never the message or context. */
  public response(): ErrorResponse<T> {
    return {
      message: this.displayMessage,
      type: this.type,
      validationErrors: this.validationErrors,
      requestId: this.requestId,
      id: this.id,
    };
  }

  public static getDisplayMessage(type: ErrorType): string {
    const t: ErrorTypeDisplayMessageMap = getTranslation(translations).errors;
    return t[type] ?? t.default;
  }

  /**
   * Rebuilds the error a server reported, so client code can treat a remote
   * failure like a local one. Logging and capture are off: the server already
   * reported it under the same id.
   */
  public static parseResponse<T extends ErrorType = ErrorType>(
    message: string,
    response: ErrorResponse<T>,
    options: AppErrorOptions = {},
  ): AppError<T> {
    const {
      message: displayMessage,
      type,
      validationErrors,
      requestId,
      id,
    } = response;
    return new AppError(message, type, {
      ...options,
      requestId,
      id,
      displayMessage,
      validationErrors,
      disableLogging: true,
      capture: false,
    });
  }

  /**
   * Wraps an unknown thrown value, keeping the original as `cause` and reusing
   * its message when it has one, the type otherwise.
   */
  public static from<T extends ErrorType>(
    error: unknown,
    type: T,
    options: AppErrorOptions = {},
  ): AppError<T> {
    // Hono's `csrf()` throws its `HTTPException` without a message.
    const message = (error instanceof Error && error.message) || type;
    return new AppError(message, type, {
      ...options,
      cause: error,
    });
  }

  /**
   * Like `from`, but passes an existing `AppError` through untouched, so an
   * error normalized further down the stack is not reported or re-identified
   * twice. `options` therefore apply only when wrapping something else; to add
   * detail to an error you did not create, correlate through its id instead.
   */
  public static fromInternal(
    error: unknown,
    type: ErrorType,
    options: AppErrorOptions = {},
  ): AppError {
    if (error instanceof AppError) {
      return error;
    }
    return AppError.from(error, type, options);
  }
}
