---
"@fransek/create-start": minor
---

Both templates ship a Dependabot config (weekly grouped updates for npm and GitHub Actions, with a three-day cooldown so pnpm's minimum release age doesn't reject them) and a `start-review` agent skill that runs the checks CI runs and reviews a diff against the architecture, writing its report to the gitignored `.reviews/`. `start-review` is also in `skills/` for `npx skills add fransek/start-lib`. The READMEs point to the Better Auth, Neon and TanStack skills for `npx skills add`.
