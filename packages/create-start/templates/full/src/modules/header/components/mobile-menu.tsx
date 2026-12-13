import { Button } from "@fransek/ui/button";
import { Drawer } from "@fransek/ui/drawer";
import { Menu } from "lucide-react";
import { useState } from "react";
import { useHeaderTranslations } from "../lib/translations";
import { Links } from "./links";
import type { ThemeToggleProps } from "./theme-toggle";
import { ThemeToggle } from "./theme-toggle";

export function MobileMenu(props: ThemeToggleProps) {
  const t = useHeaderTranslations();
  const [open, setOpen] = useState(false);

  return (
    <Drawer
      open={open}
      onOpenChange={setOpen}
      direction="left"
      width="18rem"
      // Above the sticky header (z-50).
      portalProps={{ className: "z-100 sm:hidden" }}
      trigger={
        // Icon-only, so it needs a name: on a phone it is the only way into
        // the navigation.
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t.openMenu}
          className="sm:hidden"
        >
          <Menu className="size-5" />
        </Button>
      }
    >
      <Drawer.Title className="sr-only">{t.menu}</Drawer.Title>
      <nav aria-label={t.navigation} className="flex flex-col gap-4 pt-2">
        <Links className="body-md py-1" onNavigate={() => setOpen(false)} />
      </nav>
      <div className="mt-4 border-t pt-4">
        <ThemeToggle {...props} />
      </div>
    </Drawer>
  );
}
