import config from "@fransek/start/app/config";
import type { ModuleProps } from "@fransek/start/module";
import { createModule } from "@fransek/start/module";
import { mergeProps } from "@fransek/ui/utils";
import { useFooterTranslations } from "./lib/translations";

function Footer(props: ModuleProps<"footer">) {
  const t = useFooterTranslations();

  return (
    <footer {...mergeProps(props, { className: "border-t px-4 py-8" })}>
      <div className="mx-auto flex w-full max-w-5xl justify-center sm:justify-start">
        <p className="body-sm text-muted-fg">
          {t.copyright(new Date().getFullYear(), config.shortName)}
        </p>
      </div>
    </footer>
  );
}

export default createModule(Footer);
