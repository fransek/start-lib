---
"@fransek/create-start": minor
---

Scaffolded apps now come with their project tooling: ESLint (`lint`), Prettier (`format`, `check`), Vitest (`test`) with a first test of the API, Husky commit hooks running lint-staged, the affected tests and commitlint, a GitHub Actions CI workflow (lint, typecheck, formatting, tests, and a build that fails on a stale route tree) and a PR-title check for Conventional Commits, VS Code settings and a `CLAUDE.md`. The full template adds Playwright end-to-end tests (`test:e2e`) and CI jobs for `db:check` and the end-to-end tests against Postgres. The git repository is now created before the install, so Husky sets up the hooks straight away.

The CLI is now pnpm-only: it always installs with pnpm, and the `--package-manager` option is gone, along with npm, Yarn and Bun support in the generated docs.
