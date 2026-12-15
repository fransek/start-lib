---
"@fransek/start": minor
"@fransek/create-start": minor
---

The package ships a stylesheet, so an app's `styles.css` writes `@import "@fransek/start";` instead of `@source "../node_modules/@fransek/start/dist";`. Its `@source` resolves against the package itself, so it holds wherever the package is installed, monorepos included. The templates use it; an existing app can swap the line.

The templates also drop `@tailwindcss/typography`, which nothing in them used.
