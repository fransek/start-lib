# Start app

A [TanStack Start](https://tanstack.com/start) app built on
[`@fransek/start`](https://github.com/fransek/start-lib/tree/main/packages/start),
with every feature it offers turned on: a Postgres database, auth, analytics,
email, Redis and a URL per locale.

## Getting started

1. Start the dev server on http://localhost:3000:

   ```bash
   pnpm dev
   ```

   With `DATABASE_URL` unset, this creates a claimable
   [Neon](https://neon.new) database and writes its URL to `.env.local`.

   > [!IMPORTANT]
   > Claimable databases are deleted after 72 hours. Claim it in Neon, at the
   > link the dev server logs, to keep it, or set `DATABASE_URL` in
   > `.env.local` to a Postgres database of your own.

2. The database arrives empty. Create the tables from the migrations in
   `drizzle/`:

   ```bash
   pnpm db:migrate
   ```

The rest of `.env.example` is optional; copy it to `.env.local` and it says
what each variable does.

Then create an account from the home page and add a todo. Without Resend
set up, emails such as a password reset are written to the dev server's
console.

### Offline, against a local Postgres

With Docker running, you can use a local Postgres instead of Neon:

```bash
pnpm dev:local          # dev server on :3100 against the local Postgres
pnpm db:local:down      # stop the database and discard its data
```

`pnpm dev:local` starts the database and applies the migrations itself, and
needs no network once the Postgres image is pulled: it ignores
`DATABASE_URL` and the PostHog, Resend and Redis variables in `.env.local`, so
nothing reaches a cloud service, and email goes to the console. The database
keeps its data between runs until `pnpm db:local:down`. The end-to-end tests
use the same container, with a database of their own.

## Where things are

- `.claude/skills/` — agent skills on building with the package.
  `start-architecture` says how the app is structured: modules, their
  layers, and which may import which, which `pnpm lint` enforces.
  For the libraries underneath, add their own skills with
  [`npx skills add`](https://skills.sh): `better-auth/skills`,
  `neondatabase/agent-skills` and `tanstack-skills/tanstack-skills`.
- `start.config.ts` — the app's name, locales and theme, and the `Register`
  that types the package against this app.
- `start.translations.ts` — the strings the package shows a user, per locale.
- `public/` — the favicons and app icons, placeholders to replace under the
  same names. The root route links them, and `src/routes/site[.]webmanifest.ts`
  lists the app icons.
- `src/routes/robots[.]txt.ts`, `sitemap[.]xml.ts` and `site[.]webmanifest.ts`
  — served by handlers from `@fransek/start/seo`. Add a public page's path to
  the sitemap's `paths`.
- `src/modules/` — features, one folder each, from the view down to the
  repository. `todos` is the example, with every layer and its tests: a
  signed-in user's list, stored in Postgres, with its state in a
  `dharma-core` store in `lib/store.ts`. `auth` is the sign-in,
  sign-up and forgot-password form, `reset-password` the page the emailed
  reset link opens, `verify-email` the page the verification link lands on,
  `account` the page only a signed-in user can open, and
  `header` and `getting-started` are modules with no API of their own.
- `src/routes/$locale/` — pages, which start their modules' loaders and lay
  them out. Every page lives under a locale. `account.tsx` shows how a page
  requires a session: a signed-out visitor signs in and comes back to it.
- `src/auth/auth.ts` and `src/auth/client.ts` — your Better Auth server and
  browser client. Configure providers, plugins and session policies here.
- `src/server/app.ts` — the Hono API, served under `/api`, with Better Auth's
  endpoints mounted. Mount a module's controller here so the typed RPC client
  can see it.
- `src/db/schema.ts` — the Drizzle schema: Better Auth's tables, then the
  todos module's.
- `src/styles.css` — Tailwind and the `@fransek/ui` theme. Views are styled
  with utility classes and `@fransek/ui` components.
- `vite.config.ts` — the package's Vite plugin, where auth is turned on.

## Scripts

| Script          | What it does                                           |
| --------------- | ------------------------------------------------------ |
| `dev`           | Vite dev server on port 3000                           |
| `dev:local`     | Dev server on port 3100 against Postgres in Docker     |
| `build`         | Production build                                       |
| `preview`       | Serve the production build                             |
| `env:check`     | Validate the environment under production rules        |
| `typecheck`     | `tsc --noEmit`                                         |
| `lint`          | ESLint                                                 |
| `format`        | Prettier, then `eslint --fix`                          |
| `check`         | Check the formatting, as CI does                       |
| `test`          | Vitest, once                                           |
| `test:watch`    | Vitest, rerunning on change                            |
| `test:e2e`      | Playwright, against Postgres in Docker                 |
| `db:generate`   | Write a migration for changes to the schema            |
| `db:migrate`    | Apply the migrations to the database                   |
| `db:check`      | Check the migrations agree with each other, as CI does |
| `db:studio`     | Browse the database in Drizzle Studio                  |
| `db:local:down` | Stop the local Postgres and discard its data           |

## Checks

- **CI.** `.github/workflows/ci.yml` runs ESLint, TypeScript, Prettier, the
  unit tests and the build on every pull request and push to `main`, and fails
  when the committed `src/routeTree.gen.ts` is stale. It also checks the
  migrations and runs the end-to-end tests against Postgres, so commit the
  migrations `db:generate` writes.
  `.github/workflows/pr-lint.yml` checks that pull request titles follow
  [Conventional Commits](https://www.conventionalcommits.org), since a squash
  merge makes the title the commit message.
- **Dependency updates.** `.github/dependabot.yml` has Dependabot open a
  pull request each week for the routine bumps, one for the majors, one for
  TanStack (whose packages move together) and one for the GitHub Actions.
  It waits three days after a release, which pnpm needs anyway: it refuses a
  version published less than a day ago.
- **Commit hooks.** Husky sets them up on install, once the app is in a git
  repository. Before a commit, lint-staged formats, lints and type-checks the
  staged files and Vitest runs the tests they affect; commitlint then checks
  the message is a Conventional Commit.
- **Tests.** Unit tests sit beside the code as `*.test.ts`; see
  `src/modules/todos/server/`. Component tests render with Testing Library in
  happy-dom; see `src/modules/header/components/theme-toggle.test.tsx`.
  End-to-end tests are in `e2e/`, and
  `pnpm test:e2e` runs them against the local Postgres in Docker, in a
  database of their own that each run empties and migrates first, so they
  can run while `pnpm dev:local` is up. Playwright builds the app and serves
  it on port 3200, and the password reset against the same build in
  development mode on 3201, where email goes to the console. Set
  `E2E_DATABASE_URL` to use a database you manage instead of Docker, as CI
  does; it is then migrated but not wiped. Arguments pass through to
  Playwright (`pnpm test:e2e e2e/auth.spec.ts`). The tests need a browser:
  `pnpm exec playwright install chromium`.

## Deploying to Vercel

The build goes through [Nitro](https://nitro.build), which detects Vercel
and writes its output format, so there is no adapter to configure.

1. Import the repository in Vercel. Leave the Build Command setting at its
   default: `vercel.json` sets it.
2. Add the [Neon integration](https://vercel.com/marketplace/neon) and
   connect a database. Turn on a database branch per preview deployment, so
   previews never run against production data. The integration sets
   `DATABASE_URL` and `DATABASE_URL_UNPOOLED` for each environment.
3. Set `BETTER_AUTH_SECRET` for Production and Preview, a different one
   each (`openssl rand -base64 32` makes one), and any of the optional variables in
   `.env.example`. Leave `BETTER_AUTH_URL` unset: auth reads the deployment's
   URL from Vercel.
4. Deploy. The first build creates the tables from the migrations in
   `drizzle/`; commit any you add with `db:generate` before deploying them.

`vercel.json` builds with `pnpm env:check && pnpm db:migrate && pnpm build`:

1. **Check the environment.** `env:check` validates the server's variables
   the way the server does when it starts, under production rules, which
   previews run with too. A missing or malformed variable fails the deploy
   with every problem listed, instead of failing every request once it is
   live, so a variable scoped to Production only fails preview builds.
2. **Migrate.** `db:migrate` applies the migrations in `drizzle/` to that
   deployment's database, over the unpooled connection: a preview migrates
   its own Neon branch, production migrates production.
3. **Build.** If either step before it fails, the build never starts and the
   current deployment keeps serving.

Migrations run while the previous deployment is still serving, so a
migration has to be one the previous code can run against: add columns and
tables in one deploy, and drop the old ones in a later one. `pnpm build` on
its own never touches a database, so CI and local builds are safe anywhere.

### Previews fail with `DATABASE_URL` missing

When Neon cannot create a preview's database branch, the preview gets no
`DATABASE_URL` and its build stops at the first step. The usual reason is the
Neon project's branch limit: 10 on the free plan, and archived branches
count. Every open pull request with a preview holds one. Delete the
`preview/...` branches of closed pull requests in the Neon console, then
redeploy. To stop them piling up, turn on **Automatically delete obsolete
Neon branches** in Neon's Vercel integration settings (with **Automatically
delete head branches** in the GitHub repository), or, for an integration
installed from the Vercel Marketplace, delete the branch when a pull request
closes with Neon's
[`delete-branch-action`](https://neon.com/docs/guides/vercel-branch-cleanup#github-action-on-pr-close-recommended).

## The features

- **Database.** Query through `db` and `runQuery` from `@fransek/start/db`.
  After changing `src/db/schema.ts`, run `db:generate` and `db:migrate`.
- **Auth.** `getUser` and `requireUser` from `@fransek/start/auth/session`
  tell the server who is signed in, and `useSession` from
  `@fransek/start/auth` tells a component. Set `BETTER_AUTH_SECRET` for
  production.
- **Analytics.** On in a build that has `POSTHOG_KEY` or `VITE_POSTHOG_KEY`
  set; without one, PostHog is left out of the build. Every unexpected
  `AppError` then reports itself, and each API request is recorded.
- **Email.** Auth's emails go through Resend once `RESEND_API_KEY` and
  `EMAIL_FROM` are set. Send your own with `@fransek/start/email`.
- **Redis.** Once Upstash is set up, auth keeps its rate limits there. Use it
  yourself through `@fransek/start/redis`.
- **More languages.** Add a locale to `locales` in `start.config.ts` and its
  strings to `start.translations.ts`, starting from a copy of
  `englishTranslations`. Pages are already served under a prefix per locale.
