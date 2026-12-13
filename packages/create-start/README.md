# @fransek/create-start

Scaffolds a [TanStack Start](https://tanstack.com/start) app on
[`@fransek/start`](https://github.com/fransek/start-lib/tree/main/packages/start).

```bash
pnpm create @fransek/start my-app
```

It copies an app into `my-app`, names it after the directory, installs its
dependencies with pnpm, and makes an initial git commit. Leave out the
directory or the template to be asked for them. The apps use pnpm: their CI,
docs and scripts assume it.

## Templates

Both have the package wired up (the Vite plugin, `start.config.ts` with its
`Register`, the server entry), a Hono API under `/api` with one typed
endpoint, and a page that calls it. Both come with ESLint, Prettier, Vitest,
Husky commit hooks (lint-staged and commitlint), a GitHub Actions CI
workflow, weekly Dependabot updates, and agent skills in `.claude/skills`,
among them `start-review` for reviewing a diff before a pull request.

- **`minimal`** (the default) needs no database or environment variables to
  run: auth, the database, analytics and i18n are all left out, and its
  README says how to add each one.
- **`full`** has every feature on: a Postgres database through Drizzle, with
  migrations; Better Auth, with sign-in and password reset pages; PostHog analytics, on once a
  key is set; email through Resend; Redis through Upstash; and a URL per
  locale. It needs `DATABASE_URL` to run. It adds Playwright end-to-end
  tests, and CI jobs that check the migrations and run those tests against
  Postgres.

```bash
pnpm create @fransek/start my-app --template full
```

## Options

| Option                    | Default   |                                         |
| ------------------------- | --------- | --------------------------------------- |
| `-t`, `--template <name>` | `minimal` | `minimal` or `full`                     |
| `--no-install`            |           | Skip installing dependencies            |
| `--no-git`                |           | Skip the git repository                 |
| `-f`, `--force`           |           | Write into a directory that isn't empty |
| `-y`, `--yes`             |           | Use the defaults instead of asking      |

No git repository is made inside an existing one, such as a monorepo.

## Versions

The CLI is released together with `@fransek/start` and at the same version;
the app it creates depends on `^` that version.
