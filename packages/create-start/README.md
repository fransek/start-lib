# @fransek/create-start

Scaffolds a [TanStack Start](https://tanstack.com/start) app on
[`@fransek/start`](https://github.com/fransek/start-lib/tree/main/packages/start).

```bash
pnpm create @fransek/start my-app
# or
npm create @fransek/start@latest my-app
yarn create @fransek/start my-app
bun create @fransek/start my-app
```

It copies an app into `my-app`, names it after the directory, installs its
dependencies with the package manager you ran it with, and makes an initial
git commit. Leave out the directory or the template to be asked for them.

## Templates

Both have the package wired up (the Vite plugin, `app.config.ts` with its
`Register`, the server entry), a Hono API under `/api` with one typed
endpoint, and a page that calls it.

- **`minimal`** (the default) needs no database or environment variables to
  run: auth, the database, analytics and i18n are all left out, and its
  README says how to add each one.
- **`full`** has every feature on: a Postgres database through Drizzle, with
  migrations; Better Auth, with a sign-in page; PostHog analytics, on once a
  key is set; email through Resend; Redis through Upstash; and a URL per
  locale. It needs `DATABASE_URL` to run.

```bash
pnpm create @fransek/start my-app --template full
```

## Options

| Option                    | Default                  |                                         |
| ------------------------- | ------------------------ | --------------------------------------- |
| `-t`, `--template <name>` | `minimal`                | `minimal` or `full`                     |
| `--package-manager <pm>`  | the one that ran the CLI | `pnpm`, `npm`, `yarn` or `bun`          |
| `--no-install`            |                          | Skip installing dependencies            |
| `--no-git`                |                          | Skip the git repository                 |
| `-f`, `--force`           |                          | Write into a directory that isn't empty |
| `-y`, `--yes`             |                          | Use the defaults instead of asking      |

With npm, put options after `--`: `npm create @fransek/start@latest my-app -- --no-git`.

No git repository is made inside an existing one, such as a monorepo.

## Versions

The CLI is released together with `@fransek/start` and at the same version;
the app it creates depends on `^` that version.
