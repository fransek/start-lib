# Start app

A [TanStack Start](https://tanstack.com/start) app built on
[`@fransek/start`](https://github.com/fransek/start-lib/tree/main/packages/start).

## Getting started

Start the dev server on http://localhost:3000:

```bash
pnpm dev
```

It needs no database and no environment variables: everything optional is
left out until you add it, below.

## Where things are

- `.claude/skills/` — agent skills on building with the package.
  `start-architecture` says how the app is structured: modules, their
  layers, and which may import which, which `pnpm lint` enforces.
  For the libraries underneath, add their own skills with
  [`npx skills add`](https://skills.sh): `better-auth/skills`,
  `neondatabase/agent-skills` and `tanstack-skills/tanstack-skills`.
- `start.config.ts` — the app's name and theme, and the `Register` that types
  the package against this app.
- `public/` — the favicons and app icons, placeholders to replace under the
  same names. The root route links them, and `src/routes/site[.]webmanifest.ts`
  lists the app icons.
- `src/routes/robots[.]txt.ts`, `sitemap[.]xml.ts` and `site[.]webmanifest.ts`
  — served by handlers from `@fransek/start/seo`. Add a public page's path to
  the sitemap's `paths`.
- `src/modules/` — features, one folder each, from the view down to the
  controller and service. `greeting` is the example: the home page's
  greeting, its API and its tests. `header` and `getting-started` are
  modules with no API of their own.
- `src/routes/` — pages, which start their modules' loaders and lay them out.
- `src/server/app.ts` — the Hono API, served under `/api`. Mount a module's
  controller here so the typed RPC client can see it.
- `src/styles.css` — Tailwind and the `@fransek/ui` theme. Views are styled
  with utility classes and `@fransek/ui` components.
- `vite.config.ts` — the package's Vite plugin, where the optional features
  are turned on.

## Scripts

| Script       | What it does                     |
| ------------ | -------------------------------- |
| `dev`        | Vite dev server on port 3000     |
| `build`      | Production build                 |
| `preview`    | Serve the production build       |
| `env:check`  | Validate the env for production  |
| `typecheck`  | `tsc --noEmit`                   |
| `lint`       | ESLint                           |
| `format`     | Prettier, then `eslint --fix`    |
| `check`      | Check the formatting, as CI does |
| `test`       | Vitest, once                     |
| `test:watch` | Vitest, rerunning on change      |

## Checks

- **CI.** `.github/workflows/ci.yml` runs ESLint, TypeScript, Prettier, the
  unit tests and the build on every pull request and push to `main`, and fails
  when the committed `src/routeTree.gen.ts` is stale.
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
  `src/modules/greeting/server/service.test.ts` and `src/server/app.test.ts`.
  Component tests render with Testing Library in happy-dom; see
  `src/modules/header/components/theme-toggle.test.tsx`.

## Deploying to Vercel

The build goes through [Nitro](https://nitro.build), which detects Vercel
and writes its output format, so there is no adapter to configure. Import the
repository in Vercel and leave the Build Command setting at its default:
`vercel.json` sets it to `pnpm env:check && pnpm build`.

`env:check` validates the server's variables the way the server does when it
starts, under production rules, so a missing or malformed one fails the
deploy instead of every request once it is live. Nothing is required until a
feature is added: auth, for one, then needs `DATABASE_URL` and
`BETTER_AUTH_SECRET`. Once the app has a database, run `db:migrate` in the
build command before `build`, and see the
[full template](https://github.com/fransek/start-lib/tree/main/packages/create-start/templates/full#deploying-to-vercel)
for setting one up with Neon.

## Adding features

Each feature's dependencies are only needed once it is added.

### A database

1. Install `drizzle-orm`, `pg` and `@vercel/functions`, and `drizzle-kit`,
   `dotenv` and `@types/pg` as dev dependencies.
2. Write the schema in `src/db/schema.ts`, add a `drizzle.config.ts` that
   points at it, and register its type in `start.config.ts`:
   `dbSchema: typeof import("./src/db/schema");`.
3. Set `DATABASE_URL` in `.env.local`, and query through `db` and `runQuery`
   from `@fransek/start/db`.

### Auth

Better Auth, which stores its users in the database above.

1. Install `better-auth`, and add its tables to the schema (`npx auth
generate`).
2. Copy the full template’s `src/auth/` directory and install `@vercel/functions`.
   Enable `start({ auth: true })` in `vite.config.ts`. `getUser` and
   `requireUser` from `@fransek/start/auth/session` then see who is signed in.
3. Mount Better Auth in `src/server/app.ts`:
   `.on(["GET", "POST"], "/auth/*", (c) => auth.handler(c.req.raw))`, with
   `auth` from `../auth/auth`.
4. Set `BETTER_AUTH_SECRET` (32 characters or more) for production. Email
   (Resend) and Redis (Upstash) are optional; see `@fransek/start`'s README.

### Analytics

PostHog: every unexpected `AppError` reports itself, and each API request is
recorded.

1. Install `posthog-js`, `posthog-node` and `@posthog/react`.
2. Add `analyticsMiddleware` from `@fransek/start/analytics/middleware` to
   `src/server/app.ts`, and wrap the root document in `PostHogProvider` from
   `@fransek/start/analytics`.
3. Set `POSTHOG_KEY` and `VITE_POSTHOG_KEY` where the app is built and runs.
   That turns it on: a build without them leaves PostHog out.

### More languages

1. List them in `start.config.ts`: `locales`, `defaultLocale`, and `name` per
   locale if it differs.
2. Move the pages under `src/routes/$locale/`, and add `localeMiddleware`
   (`src/start.ts`) and `localeRewrite` (`src/router.tsx`) from
   `@fransek/start/i18n`, so each page gets a URL per locale.
3. Translate the strings the package shows a user in `start.translations.ts`,
   starting from `englishTranslations` in `@fransek/start/app`.
