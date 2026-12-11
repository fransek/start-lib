import { Spinner } from "@fransek/ui/spinner";
import { translations } from "../app/translations";
import { useTranslation } from "../i18n/hooks";
import type { LoadingProps } from "./loading";

/**
 * The package's own `Loading`: a localized spinner. Exported so a replacement
 * can wrap it rather than start over.
 */
export function DefaultLoading(props: LoadingProps) {
  const t = useTranslation(translations).shell;

  return <Spinner {...props} texts={t.loading} loopTexts={false} size="lg" />;
}
