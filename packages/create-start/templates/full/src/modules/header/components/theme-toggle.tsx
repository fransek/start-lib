import type { ThemeMode } from "@fransek/start/config";
import { ToggleGroup } from "@fransek/ui/toggle-group";
import { Tooltip } from "@fransek/ui/tooltip";
import { Monitor, Moon, Sun } from "lucide-react";
import { useHeaderTranslations } from "../lib/translations";

const OPTIONS = [
  { mode: "light", labelKey: "themeLight", Icon: Sun },
  { mode: "dark", labelKey: "themeDark", Icon: Moon },
  { mode: "auto", labelKey: "themeAuto", Icon: Monitor },
] as const;

export interface ThemeToggleProps {
  /** Null until the stored mode is read on the client. */
  mode: ThemeMode | null;
  onModeChange: (mode: ThemeMode) => void;
}

export function ThemeToggle({ mode, onModeChange }: ThemeToggleProps) {
  const t = useHeaderTranslations();

  return (
    <ToggleGroup<ThemeMode>
      aria-label={t.themeLabel}
      value={mode ? [mode] : []}
      // Pressing the active item would empty the group; a theme is always set.
      onValueChange={(value) => {
        const next = value.at(0);
        if (next) onModeChange(next);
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
