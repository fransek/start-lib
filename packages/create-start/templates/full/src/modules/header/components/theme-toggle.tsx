import type { ThemeMode } from "@fransek/start/config";
import { ToggleGroup } from "@fransek/ui/toggle-group";
import { Tooltip } from "@fransek/ui/tooltip";
import { useStore } from "dharma-react/useStore";
import { Monitor, Moon, Sun } from "lucide-react";
import { headerStore, setThemeMode } from "../lib/store";
import { useHeaderTranslations } from "../lib/translations";

const OPTIONS = [
  { mode: "light", labelKey: "themeLight", Icon: Sun },
  { mode: "dark", labelKey: "themeDark", Icon: Moon },
  { mode: "auto", labelKey: "themeAuto", Icon: Monitor },
] as const;

export function ThemeToggle() {
  const t = useHeaderTranslations();
  const mode = useStore(headerStore, (state) => state.themeMode);

  return (
    <ToggleGroup<ThemeMode>
      aria-label={t.themeLabel}
      value={mode ? [mode] : []}
      // Pressing the active item would empty the group; a theme is always set.
      onValueChange={(value) => {
        const next = value.at(0);
        if (next) setThemeMode(next);
      }}
    >
      {OPTIONS.map(({ mode: option, labelKey, Icon }) => (
        <Tooltip
          key={option}
          // Above the mobile drawer (z-100), which renders the same toggle.
          portalProps={{ className: "z-110" }}
          trigger={
            <ToggleGroup.Item
              value={option}
              aria-label={t[labelKey]}
              size="icon-sm"
              variant={(state) => (state.pressed ? "secondary" : "ghost")}
            >
              <Icon className="size-4" />
            </ToggleGroup.Item>
          }
        >
          {t[labelKey]}
        </Tooltip>
      ))}
    </ToggleGroup>
  );
}
