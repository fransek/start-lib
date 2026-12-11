# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with
code in this repository.

Start app is a [TanStack Start](https://tanstack.com/start) app built on
[`@fransek/start`](https://github.com/fransek/start-lib/tree/main/packages/start).
`README.md` says where things are and how to turn on the package's optional
features.

## Commands

```bash
npm run dev               # vite dev server on :3000
npm run build             # production build
npm run typecheck         # tsc --noEmit
npm run lint              # eslint
npm run format            # prettier --write, then eslint --fix
npm run check             # prettier --check (what CI runs)
npm run test              # vitest run
npm run test:e2e          # Playwright against a production build; needs DATABASE_URL
npm run db:generate       # write a migration after changing src/db/schema.ts
npm run db:migrate        # apply the migrations
npm run db:check          # migrations and journal agree (CI runs it)
```

CI (`.github/workflows/ci.yml`) runs lint, typecheck, `check`, the unit
tests, the build (which fails on a stale `src/routeTree.gen.ts`), `db:check`
and the end-to-end tests as separate jobs. The pre-commit hook runs
lint-staged (prettier, `eslint --fix`, `tsc --noEmit`) and
`vitest run --changed`.

## Commit and PR titles

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org)
(`@commitlint/config-conventional`, enforced by the `commit-msg` hook).
Pull request titles follow the same convention and are checked by
`.github/workflows/pr-lint.yml`, because a squash merge uses the PR title as
the commit message and so never passes through the hook.

## Conventions

- **`src/routeTree.gen.ts` is generated** by the TanStack Start Vite plugin,
  on `dev` and `build`. Never edit it by hand; commit it when it changes.
- **The API is Hono, under `/api`.** Controllers are mounted in
  `src/server/app.ts`, whose `AppType` types the RPC client, so a new
  controller has to be mounted there for the client to see it.
- **Layers return `Result` tuples** (`evercatch`) with `AppError` on the
  error side rather than throwing. Create the error where the failure
  originates and pass it up unchanged.
- **Tests sit beside the code** as `<file>.test.ts`. `vitest.config.ts`
  loads the package's Vite plugin, which any test that imports
  `@fransek/start` needs.
