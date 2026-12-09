import { Result, ResultAsync } from "evercatch";
import { ERROR_TYPE_STATUS_CODE_MAP } from "../error/constants";
import { AppError } from "../error/error";
import { errorResponseSchema } from "../error/schemas";
import type {
  ApiResponse,
  AppErrorOptions,
  ErrorStatusCodeOf,
  ErrorType,
  SuccessData,
} from "../error/types";

/**
 * Reverse lookup of `ERROR_TYPE_STATUS_CODE_MAP`, falling back to `UNKNOWN`.
 * Where types share a status, the first declared in the map wins.
 */
export const mapStatusToErrorType = (status: number): ErrorType =>
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  (Object.entries(ERROR_TYPE_STATUS_CODE_MAP).find(
    ([, code]) => code === status,
  )?.[0] as ErrorType) || AppError.Type.UNKNOWN;

/** The status an error type is served with. Unmapped types get a 500. */
export const mapErrorTypeToStatus = <T extends ErrorType>(
  type: T,
): ErrorStatusCodeOf<T> =>
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  (ERROR_TYPE_STATUS_CODE_MAP[type] || 500) as ErrorStatusCodeOf<T>;

/**
 * Awaits the RPC request itself, turning a connection that never completed into
 * a `NETWORK` error rather than a rejection.
 */
async function handleRequest<TRes extends ApiResponse>(
  req: Promise<TRes>,
  errorOptions: AppErrorOptions = {},
) {
  return await ResultAsync.from(req, (e) =>
    AppError.from(e, AppError.Type.NETWORK, {
      description: "Processing request",
      ...errorOptions,
    }),
  );
}

/** Reads a successful response body as JSON. */
async function processJsonResponse<TRes extends ApiResponse>(
  res: TRes,
  errorOptions: AppErrorOptions = {},
) {
  const [parseError, data] = await ResultAsync.from(res.json(), (e) =>
    AppError.from(e, AppError.Type.CLIENT, {
      description: "Parsing response body",
      ...errorOptions,
    }),
  );
  if (parseError) return Result.err(parseError);
  return Result.ok(data as SuccessData<TRes>);
}

/** Reads a successful response body as text. */
async function processTextResponse<TRes extends ApiResponse>(
  res: TRes,
  errorOptions: AppErrorOptions = {},
) {
  const [parseError, data] = await ResultAsync.from(res.text(), (e) =>
    AppError.from(e, AppError.Type.CLIENT, {
      description: "Parsing response body",
      ...errorOptions,
    }),
  );
  if (parseError) return Result.err(parseError);
  return Result.ok(data as SuccessData<TRes>);
}

/**
 * Rebuilds the `AppError` a failed response reports. Every failure the app
 * serves is an `ErrorResponse` in JSON, whatever the route's success media
 * type. A body that is not one came from in front of the app — a platform 502
 * or 504, a function that crashed before Hono ran — so nothing on the server
 * reported it: it is typed from its status and reported here.
 */
async function processErrorResponse<TRes extends ApiResponse>(
  res: TRes,
  errorOptions: AppErrorOptions = {},
) {
  const message = `Status ${res.status}`;
  const body = await ResultAsync.tryOr(res.json(), undefined);
  const parsed = errorResponseSchema.safeParse(body);

  if (parsed.success) {
    return Result.err(
      AppError.parseResponse(message, parsed.data, errorOptions),
    );
  }

  return Result.err(
    new AppError(message, mapStatusToErrorType(res.status), {
      description: "Processing error response",
      // Whatever the status says: the app did not answer, so even a 404 here
      // is something in front of it misbehaving rather than a caller's mistake.
      capture: true,
      ...errorOptions,
      context: {
        ...errorOptions.context,
        status: res.status,
        // Where Vercel names the failure, e.g. FUNCTION_INVOCATION_TIMEOUT.
        vercelError: res.headers.get("x-vercel-error") ?? undefined,
      },
    }),
  );
}

/** The successful statuses that carry no body. */
const CONTENTLESS_STATUS_CODES: readonly number[] = [204, 205];

/**
 * The media type of a response, without its parameters. Matching the raw header
 * is not safe: `c.text()` without an explicit status takes a fast path through
 * the platform's own `Response`, which spells the charset `text/plain;charset=UTF-8`
 * — no space — where Hono's own default spells it with one.
 */
const parseMediaType = (contentType: string | null) =>
  contentType?.split(";")[0].trim().toLowerCase() || null;

/**
 * Turns an RPC response into a `Result`, so callers branch on an error value
 * instead of catching. A failure is rebuilt into the `AppError` the server
 * reported, or typed from its status when no server reported one; a success
 * body that will not parse becomes a `CLIENT` error. The body is
 * read as whatever the response's media type declares, so a `textResponse`
 * route resolves to its string and a bodyless success to `null`.
 */
async function processResponse<TRes extends ApiResponse>(
  res: TRes,
  errorOptions: AppErrorOptions = {},
) {
  if (!res.ok) return processErrorResponse(res, errorOptions);

  if (CONTENTLESS_STATUS_CODES.includes(res.status))
    return Result.ok(null as SuccessData<TRes>);

  const mediaType = parseMediaType(res.headers.get("content-type"));
  switch (mediaType) {
    case "application/json":
      return processJsonResponse(res, errorOptions);
    case "text/plain":
      return processTextResponse(res, errorOptions);
    default:
      return Result.err(
        new AppError(
          `Unsupported content type: ${mediaType ?? "none"}`,
          AppError.Type.CLIENT,
          {
            description: "Processing response",
            ...errorOptions,
          },
        ),
      );
  }
}

/**
 * `processResponse` plus the request itself, reporting a connection that never
 * completed as a `NETWORK` error. The one client code normally calls.
 *
 * @example
 * async function createTodo(title: string) {
 *   const req = client.api.todos.$post({ json: { title } });
 *   return await invokeRPC(req);
 * }
 */
export async function invokeRPC<TRes extends ApiResponse>(
  req: Promise<TRes>,
  errorOptions: AppErrorOptions = {},
) {
  const [error, res] = await handleRequest(req, errorOptions);
  if (error) return Result.err(error);
  return processResponse(res, errorOptions);
}
