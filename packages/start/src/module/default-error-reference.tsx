import { translations } from "../app/translations";
import { useTranslation } from "../i18n/hooks";
import type { ErrorReferenceProps } from "./error-reference";

/** The package's own `ErrorReference`: the request id, or the error's own. */
export function DefaultErrorReference({ error }: ErrorReferenceProps) {
  const t = useTranslation(translations).shell;

  // The request id correlates the whole request, so it is the more useful of
  // the two — but only a failure that came from a server carries one. A
  // client-side error falls back to its own id.
  return error.requestId ? t.requestId(error.requestId) : t.errorId(error.id);
}
