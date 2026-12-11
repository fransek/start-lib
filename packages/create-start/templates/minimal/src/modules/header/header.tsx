import config from "@fransek/start/app/config";
import type { ModuleProps } from "@fransek/start/module";
import { createModule } from "@fransek/start/module";
import { mergeProps } from "@fransek/ui/utils";
import { Link } from "@tanstack/react-router";
import { Zap } from "lucide-react";
import { ThemeToggle } from "./components/theme-toggle";
import { useHeaderTranslations } from "./lib/translations";

function Header(props: ModuleProps<"header">) {
  const t = useHeaderTranslations();

  return (
    <header
      {...mergeProps(props, {
        className:
          "bg-background/80 sticky top-0 z-50 border-b px-4 backdrop-blur",
      })}
    >
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-4">
        <Link
          to="/"
          aria-label={t.home}
          className="focus-visible:focus-outline flex items-center gap-2 rounded-md font-semibold tracking-tight"
        >
          <span className="bg-primary text-on-primary grid size-7 place-items-center rounded-md">
            <Zap className="size-4" />
          </span>
          {config.shortName}
        </Link>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

export default createModule(Header);
