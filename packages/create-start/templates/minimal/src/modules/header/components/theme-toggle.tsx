import type { ThemeMode } from "@fransek/start/config";
import {
  applyThemeMode,
  followSystemTheme,
  readStoredThemeMode,
  writeStoredThemeMode,
} from "@fransek/start/theme";
import { ToggleGroup } from "@fransek/ui/toggle-group";
import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { useHeaderTranslations } from "../lib/translations";

const OPTIONS = [
  { mode: "light", labelKey: "themeLight", Icon: Sun },
  { mode: "dark", labelKey: "themeDark", Icon: Moon },
  { mode: "auto", labelKey: "themeAuto", Icon: Monitor },
] as const;

export function ThemeToggle() {
  const t = useHeaderTranslations();
  // Unknown until mounted: the server cannot read the visitor's storage, and
  // guessing would render a pressed item that hydration then contradicts.
  const [mode, setMode] = useState<ThemeMode | null>(null);

  useEffect(() => setMode(readStoredThemeMode()), []);

  useEffect(() => {
    if (!mode) return;
    applyThemeMode(mode);
    return mode === "auto" ? followSystemTheme() : undefined;
  }, [mode]);

  return (
    <ToggleGroup<ThemeMode>
      aria-label={t.themeLabel}
      className="flex gap-1"
      value={mode ? [mode] : []}
      // Pressing the active item would empty the group; a theme is always set.
      onValueChange={(value) => {
        const next = value.at(0);
        if (!next) return;
        writeStoredThemeMode(next);
        setMode(next);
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
