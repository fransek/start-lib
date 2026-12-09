import uiTheme from "@fransek/ui/theme.css?raw";

const blocks = [...uiTheme.matchAll(/([^{}]+)\{([^{}]*)\}/g)];

// Only blocks that apply to :root, which leaves out the dark values: an email
// cannot follow the app's theme toggle, and inbox dark modes recolour on their
// own.
const lightVariables = blocks
  .filter(([, selector]) =>
    selector.split(",").some((part) => part.trim() === ":root"),
  )
  .map(([, , declarations]) => declarations);

const colorTokens = uiTheme.match(/--color-[\w-]+:\s*var\([^)]*\)/g) ?? [];

/**
 * The @fransek/ui colour tokens as a theme for react-email's `<Tailwind>`, so
 * `bg-primary` in an email is the app's primary. `<Tailwind>` resolves the
 * variables and converts `oklch` to `rgb` as it inlines, since email clients
 * support neither. It cannot take the package's stylesheet whole: the variants
 * and utilities in it do not nest inside the theme layer, so only the light
 * variables and the `--color-*` mappings are passed.
 */
export const emailTheme = `:root{${lightVariables.join(";")}}@theme inline{${colorTokens.join(";")}}`;
