import { translations } from "../app/translations";
import type { AppError } from "../error/error";
import { useTranslation } from "../i18n/hooks";

/**
 * The id a user can quote back to find this failure in the logs. Shared by
 * every surface that shows an `AppError`, so a report reads the same wherever
 * it was taken from.
 */
export function ErrorReference({ error }: { error: AppError }) {
  const t = useTranslation(translations).shell;

  // The request id correlates the whole request, so it is the more useful of
  // the two — but only a failure that came from a server carries one. A
  // client-side error falls back to its own id.
  return error.requestId ? t.requestId(error.requestId) : t.errorId(error.id);
}
