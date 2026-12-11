---
"@fransek/create-start": minor
---

Scaffolded apps now come with their project tooling: ESLint (`lint`), Prettier (`format`, `check`), Vitest (`test`) with a first test of the API, Husky commit hooks running lint-staged, the affected tests and commitlint, a GitHub Actions CI workflow (lint, typecheck, formatting, tests, and a build that fails on a stale route tree) and a PR-title check for Conventional Commits, VS Code settings and a `CLAUDE.md`. The full template adds Playwright end-to-end tests (`test:e2e`) and CI jobs for `db:check` and the end-to-end tests against Postgres. The CI setup and the docs' commands follow the package manager the app was created with, and the git repository is now created before the install, so Husky sets up the hooks straight away.
