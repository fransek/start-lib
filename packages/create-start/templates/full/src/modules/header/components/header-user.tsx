import { useReloadSession, useSession } from "@fransek/start/auth";
import { useLocale } from "@fransek/start/i18n";
import { toast } from "@fransek/start/toast";
import { buttonStyles } from "@fransek/ui/button";
import { Menu } from "@fransek/ui/menu";
import { Link } from "@tanstack/react-router";
import { useStore } from "dharma-react/useStore";
import { LogOut, UserRound } from "lucide-react";
import { Avatar } from "../../../components/avatar/avatar";
import { headerStore, signOut } from "../lib/store";
import { useHeaderTranslations } from "../lib/translations";

export function HeaderUser() {
  const t = useHeaderTranslations();
  const locale = useLocale();
  const user = useSession();
  const reloadSession = useReloadSession();
  const signingOut = useStore(headerStore, (state) => state.signingOut);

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
    const error = await signOut();
    // A toast rather than a throw: the header is in the root shell and never
    // unmounts, so an error card here could not be navigated away from.
    if (error) return toast.error(error);
    await reloadSession({ to: "/$locale", params: { locale } });
  }

  return (
    <Menu
      trigger={
        <button
          type="button"
          aria-label={t.accountMenu(user.name)}
          className="rounded-full focus-visible:focus-outline focus-visible:outline-offset-1"
        >
          <Avatar size="sm" user={user} />
        </button>
      }
      positionerProps={{
        align: "end",
        // Above the sticky header (z-50), which the popup overlaps.
        className: "z-60",
      }}
    >
      <Menu.Group label={user.email}>
        <Menu.LinkItem
          // Client-side navigation keeps the page, so the menu would stay open.
          closeOnClick
          render={<Link to="/$locale/account" params={{ locale }} />}
        >
          <UserRound className="size-4" />
          {t.account}
        </Menu.LinkItem>
        <Menu.Item
          variant="danger"
          disabled={signingOut}
          onClick={() => void handleSignOut()}
        >
          <LogOut className="size-4" />
          {t.signOut}
        </Menu.Item>
      </Menu.Group>
    </Menu>
  );
}
