import { Button } from "@fransek/ui/button";
import { translations } from "../app/translations";
import { useTranslation } from "../i18n/hooks";
import type { AppErrorComponentProps } from "./app-error-component";
import { ErrorReference } from "./error-reference";

/**
 * The package's own `AppErrorComponent`: a localized card with a retry button
 * and the id to quote. Exported so a replacement can wrap it.
 */
export function DefaultAppErrorComponent({
  error,
  onRetry,
}: AppErrorComponentProps) {
  const t = useTranslation(translations).shell;

  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-4 p-6">
      <h2 className="heading-lg">{t.errorTitle}</h2>
      <p className="body-sm text-body text-center">{error.displayMessage}</p>
      <Button variant="outline" onClick={onRetry}>
        {t.errorRetry}
      </Button>
      <div>
        <p className="text-muted-fg text-center text-xs">
          <ErrorReference error={error} />
        </p>
      </div>
    </div>
  );
}
