import { Button } from "@fransek/ui/button";
import { translations } from "../app/translations";
import { localizePath } from "../i18n/config";
import { useLocale, useTranslation } from "../i18n/hooks";
import type { NotFoundProps } from "./not-found";

/**
 * The package's own `NotFound`: a localized message and a link to the home
 * page. Exported so a replacement can wrap it.
 */
// The props are taken so a replacement can tell where the miss happened; the
// package's own page does not need them.
export function DefaultNotFound(_props: NotFoundProps) {
  const locale = useLocale();
  const t = useTranslation(translations).shell;

  // A plain anchor rather than `Link`: the package cannot know whether the
  // application's home is `/` or `/$locale`, and a 404 is a fine place for a
  // full page load.
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="heading-xl">{t.notFoundTitle}</h1>
      <p className="body-sm text-body">{t.notFoundMessage}</p>
      <Button
        variant="link"
        nativeButton={false}
        render={<a href={localizePath(locale, "/")} />}
      >
        {t.notFoundHome}
      </Button>
    </div>
  );
}
