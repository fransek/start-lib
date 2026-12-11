# Theme

`@fransek/start/theme`

Light, dark and system ("auto") modes, applied before the first paint so a
page never flashes the other scheme while it hydrates. The colours themselves
come from the stylesheet (`@fransek/ui`); this area picks which set applies.

## Setup

Render `ThemeHead` in the root route's `<head>`, and suppress the hydration
warning on `<html>`, whose class the script changes before React hydrates:

```tsx
// src/routes/__root.tsx
import { ThemeHead } from "@fransek/start/theme";

<html lang={locale} suppressHydrationWarning>
  <head>
    <ThemeHead />
    <HeadContent />
  </head>
  …
</html>;
```

`ThemeHead` renders the script that applies the stored mode (through
`ScriptOnce`, so it carries the CSP nonce) and a `theme-color` meta tag per
scheme, from the config's `theme.browserColor`. The mode before a visitor picks
one is the config's `theme.defaultMode`.

## A mode switcher

```tsx
import {
  applyThemeMode,
  followSystemTheme,
  readStoredThemeMode,
  writeStoredThemeMode,
} from "@fransek/start/theme";
import type { ThemeMode } from "@fransek/start/config";

function ThemeSwitcher() {
  const [mode, setMode] = useState<ThemeMode>(readStoredThemeMode);

  useEffect(() => {
    applyThemeMode(mode);
    if (mode === "auto") return followSystemTheme();
  }, [mode]);

  function choose(next: ThemeMode) {
    writeStoredThemeMode(next);
    setMode(next);
  }

  // …
}
```

- `readStoredThemeMode()`: the visitor's pick, or the default. The default on
  the server.
- `writeStoredThemeMode(mode)`: stores the pick in `localStorage`.
- `applyThemeMode(mode)`: puts the document in a mode: the `light` or `dark`
  class, `data-theme` for a picked mode, `color-scheme`, and the
  `theme-color` tags.
- `followSystemTheme()`: reapplies `auto` when the system's scheme changes, and
  returns the unsubscribe, for an effect.
- `themeInitScript`: the script `ThemeHead` renders, as a string.
