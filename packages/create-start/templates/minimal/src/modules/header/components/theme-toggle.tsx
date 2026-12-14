import type { ThemeMode } from "@fransek/start/config";
import { followSystemTheme } from "@fransek/start/theme";
import { ToggleGroup } from "@fransek/ui/toggle-group";
import { useStore } from "dharma-react/useStore";
import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect } from "react";
import { headerStore, loadThemeMode, setThemeMode } from "../lib/store";
import { useHeaderTranslations } from "../lib/translations";

const OPTIONS = [
  { mode: "light", labelKey: "themeLight", Icon: Sun },
  { mode: "dark", labelKey: "themeDark", Icon: Moon },
  { mode: "auto", labelKey: "themeAuto", Icon: Monitor },
] as const;

export function ThemeToggle() {
  const t = useHeaderTranslations();
  const mode = useStore(headerStore, (state) => state.themeMode);

  useEffect(loadThemeMode, []);

  useEffect(() => (mode === "auto" ? followSystemTheme() : undefined), [mode]);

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
        <ToggleGroup.Item
          key={option}
          value={option}
          aria-label={t[labelKey]}
          size="icon-sm"
          variant={(state) => (state.pressed ? "secondary" : "ghost")}
        >
          <Icon className="size-4" />
        </ToggleGroup.Item>
      ))}
    </ToggleGroup>
  );
}
