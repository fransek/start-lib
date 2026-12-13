import type { ModuleProps } from "@fransek/start/module";
import { createModule } from "@fransek/start/module";
import { TooltipProvider } from "@fransek/ui/tooltip";
import { mergeProps } from "@fransek/ui/utils";
import { HeaderUser } from "./components/header-user";
import { Links } from "./components/links";
import { Logo } from "./components/logo";
import { MobileMenu } from "./components/mobile-menu";
import { ThemeToggle } from "./components/theme-toggle";
import { useHeaderTranslations } from "./lib/translations";
import { useThemeMode } from "./lib/use-theme-mode";

function Header(props: ModuleProps<"header">) {
  const t = useHeaderTranslations();
  const [mode, setMode] = useThemeMode();

  return (
    <header
      {...mergeProps(props, {
        className:
          "bg-background/80 sticky top-0 z-50 border-b px-4 backdrop-blur",
      })}
    >
      {/* One provider, so the tooltips' delay carries from item to item. */}
      <TooltipProvider>
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-4">
          <MobileMenu mode={mode} onModeChange={setMode} />
          <Logo />
          <nav
            aria-label={t.navigation}
            className="ml-4 hidden items-center gap-6 sm:flex"
          >
            <Links />
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden sm:block">
              <ThemeToggle mode={mode} onModeChange={setMode} />
            </div>
            <HeaderUser />
          </div>
        </div>
      </TooltipProvider>
    </header>
  );
}

export default createModule(Header);
