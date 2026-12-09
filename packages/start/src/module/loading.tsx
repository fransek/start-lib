import { Spinner } from "@fransek/ui/spinner";
import { mergeProps } from "@fransek/ui/utils";
import { translations } from "../app/translations";
import { useTranslation } from "../i18n/hooks";
import type { ComponentProps } from "./types";

/** The default suspense fallback for modules. */
export default function Loading(props: ComponentProps<typeof Spinner>) {
  const t = useTranslation(translations).shell;

  return (
    <Spinner
      {...mergeProps(props, {
        texts: t.loading,
        loopTexts: false,
        size: "lg",
      })}
    />
  );
}
