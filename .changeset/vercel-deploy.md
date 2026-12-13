---
"@fransek/start": minor
"@fransek/create-start": minor
---

Deploy to Vercel. `fransek-start check-env`, the package's new command line, validates the server environment under production rules against the features the app's Vite config turns on, so a bad variable fails a deploy instead of every request; the `start()` plugin exposes those features as `api.features()`. Both templates now build through Nitro (Vercel output on Vercel) and ship a `vercel.json` that runs `pnpm env:check` first; the full template then migrates, over `DATABASE_URL_UNPOOLED` when Neon's Vercel integration sets it, and its README covers deploying with Neon.
