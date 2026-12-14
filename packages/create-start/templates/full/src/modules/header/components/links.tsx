import { useSession } from "@fransek/start/auth";
import { useLocale } from "@fransek/start/i18n";
import { cn } from "@fransek/ui/utils";
import { Link } from "@tanstack/react-router";
import { House, UserRound } from "lucide-react";
import { useHeaderTranslations } from "../lib/translations";

export interface LinksProps {
  className?: string;
  /** Called when a link is followed, so the mobile drawer can close. */
  onNavigate?: () => void;
}

/** The site's pages, shared by the desktop bar and the mobile drawer. */
export function Links({ className, onNavigate }: LinksProps) {
  const t = useHeaderTranslations();
  const locale = useLocale();
  const user = useSession();

  const linkProps = {
    params: { locale },
    className: cn(
      "flex items-center gap-2 rounded-md body-sm font-medium text-muted-fg transition-colors hover:text-foreground focus-visible:focus-outline",
      className,
    ),
    activeProps: { className: "text-foreground" },
    onClick: onNavigate,
  };

  return (
    <>
      <Link
        to="/$locale"
        activeOptions={{ exact: true, includeSearch: false }}
        {...linkProps}
      >
        <House className="size-4" />
        {t.home}
      </Link>
      {/* Signed out it would only redirect to sign-in, which the header
          already offers. */}
      {user && (
        <Link to="/$locale/account" {...linkProps}>
          <UserRound className="size-4" />
          {t.account}
        </Link>
      )}
    </>
  );
}
