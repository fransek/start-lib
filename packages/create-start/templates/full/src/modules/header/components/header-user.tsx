import { signOut, useReloadSession, useSession } from "@fransek/start/auth";
import { useLocale } from "@fransek/start/i18n";
import { toast } from "@fransek/start/toast";
import { Button, buttonStyles } from "@fransek/ui/button";
import { Link } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { useState } from "react";
import { useHeaderTranslations } from "../lib/translations";

export function HeaderUser() {
  const t = useHeaderTranslations();
  const locale = useLocale();
  const user = useSession();
  const reloadSession = useReloadSession();
  const [signingOut, setSigningOut] = useState(false);

  if (!user) {
    return (
      <Link
        to="/$locale/sign-in"
        params={{ locale }}
        className={buttonStyles({ variant: "outline", size: "sm" })}
      >
        {t.signIn}
      </Link>
    );
  }

  async function handleSignOut() {
    setSigningOut(true);
    const [error] = await signOut();
    setSigningOut(false);
    // A toast rather than a throw: the header is in the root shell and never
    // unmounts, so an error card here could not be navigated away from.
    if (error) return toast.error(error);
    await reloadSession({ to: "/$locale", params: { locale } });
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        to="/$locale/account"
        params={{ locale }}
        className="body-sm text-muted-fg hover:text-foreground focus-visible:focus-outline hidden max-w-48 truncate rounded-md sm:block"
      >
        {user.email}
      </Link>
      <Button
        variant="ghost"
        size="sm"
        disabled={signingOut}
        onClick={() => void handleSignOut()}
      >
        <LogOut className="size-4" />
        {t.signOut}
      </Button>
    </div>
  );
}
