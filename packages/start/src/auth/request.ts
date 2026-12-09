import { Result, ResultAsync } from "evercatch";
import { AppError } from "../error/error";
import type { AppErrorOptions } from "../error/types";
import type { Locale } from "../i18n/config";
import { getTranslation } from "../i18n/translation";

type AuthResponse<TData> = {
  data: TData | null;
  error: { message?: string; code?: string; status?: number } | null;
};

export type AuthErrorMessages = Record<string, Record<Locale, string>>;

type ProcessAuthRequestOptions = AppErrorOptions & {
  /**
   * Localized copy for the Better Auth error codes the caller expects, since
   * Better Auth's own `message` is English only and would otherwise put
   * "Invalid email or password" inside an otherwise Swedish form. The strings
   * belong to whoever renders them, so they are passed in rather than declared
   * here. A code that is absent falls back to the `AUTH` type's localized
   * default, and the English text stays as the log message.
   */
  messagesByCode?: AuthErrorMessages;
};

/**
 * Turns a Better Auth call into the `Result` the rest of the app speaks. It
 * reports failures in the resolved value rather than by throwing, so both
 * channels are funnelled here: a rejected promise becomes a `NETWORK` error, a
 * populated `error` field an `AUTH` one — or `RATE_LIMITED` for Better Auth's
 * limiter, which answers 429 with no code to localize.
 */
export async function processAuthRequest<TData>(
  req: Promise<AuthResponse<TData>>,
  { messagesByCode, ...errorOptions }: ProcessAuthRequestOptions = {},
) {
  const [requestError, res] = await ResultAsync.from(req, (e) =>
    AppError.from(e, AppError.Type.NETWORK, {
      description: "Processing auth request",
      ...errorOptions,
    }),
  );
  if (requestError) return Result.err(requestError);

  if (res.error) {
    const localized = res.error.code
      ? messagesByCode?.[res.error.code]
      : undefined;

    const type =
      res.error.status === 429
        ? AppError.Type.RATE_LIMITED
        : AppError.Type.AUTH;

    return Result.err(
      new AppError(res.error.message || "Auth request failed", type, {
        description: "Processing auth request",
        // Undefined for an unknown code, so `AppError` falls back to the
        // localized default rather than to English.
        displayMessage: localized && getTranslation(localized),
        context: { code: res.error.code },
        ...errorOptions,
      }),
    );
  }

  return Result.ok(res.data as TData);
}
