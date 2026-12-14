import config from "@fransek/start/app/config";
import { useLocale } from "@fransek/start/i18n";
import { cn } from "@fransek/ui/utils";
import { Link } from "@tanstack/react-router";
import { Zap } from "lucide-react";
import { useHeaderTranslations } from "../lib/translations";

export function Logo({ className }: { className?: string }) {
  const t = useHeaderTranslations();
  const locale = useLocale();

  return (
    <Link
      to="/$locale"
      params={{ locale }}
      aria-label={t.home}
      className={cn(
        "flex items-center gap-2 rounded-md font-semibold tracking-tight focus-visible:focus-outline",
        className,
      )}
    >
      <span className="grid size-7 place-items-center rounded-md bg-primary text-on-primary">
        <Zap className="size-4" />
      </span>
      {config.shortName}
    </Link>
  );
}
