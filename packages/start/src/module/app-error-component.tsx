import { Button } from "@fransek/ui/button";
import { translations } from "../app/translations";
import type { AppError } from "../error/error";
import { useTranslation } from "../i18n/hooks";
import { ErrorReference } from "./error-reference";

export interface AppErrorComponentProps {
  error: AppError;
  onRetry: () => void;
}

/** The fallback the error boundary and the router's error component share. */
export function AppErrorComponent({ error, onRetry }: AppErrorComponentProps) {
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
