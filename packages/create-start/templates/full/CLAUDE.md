# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with
code in this repository.

Start app is a [TanStack Start](https://tanstack.com/start) app built on
[`@fransek/start`](https://github.com/fransek/start-lib/tree/main/packages/start).
`README.md` says where things are and how to turn on the package's optional
features.

The `start-architecture` skill in `.claude/skills/` is the authority on where
code belongs: the module layers, what each may do, and which part of `src`
may import which. Read it before adding or moving feature code.
`start-review` reviews a diff against it; use it before opening a pull
request.

## Commands

```bash
pnpm dev              # vite dev server on :3000
pnpm dev:local        # vite dev server on :3100 against a local Postgres in Docker, offline
pnpm build            # production build (through Nitro; Vercel output on Vercel)
pnpm env:check        # validate the server env under production rules (vercel.json runs it first)
pnpm typecheck        # tsc --noEmit
pnpm lint             # eslint
pnpm format           # prettier --write, then eslint --fix
pnpm check            # prettier --check (what CI runs)
pnpm test             # vitest run
pnpm test:e2e         # Playwright against a production build and a local Postgres in Docker (see README)
pnpm db:generate      # write a migration after changing src/db/schema.ts
pnpm db:migrate       # apply the migrations
pnpm db:check         # migrations and journal agree (CI runs it)
pnpm db:local:down    # stop the local Postgres and discard its data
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

- **Modules never import other modules**, and the other directions between
  `src` elements are enforced too: `eslint-plugin-boundaries` in
  `eslint.config.js` fails `pnpm lint` on any import it does not allow. Share
  through `src/shared`, `src/components` or `src/db` instead; pages and
  `src/server/app.ts` may import modules.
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
  `@fransek/start` needs. Tests run in Node; a component test opts into a
  DOM with a `// @vitest-environment happy-dom` first line and renders with
  Testing Library (see `theme-toggle.test.tsx`).
- **The React Compiler memoizes components** (`vite.config.ts`), so don't
  reach for `useMemo`, `useCallback` or `memo` for performance.
