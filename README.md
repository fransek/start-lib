# start-lib

Home of [`@fransek/start`](packages/start), the shared foundations of the
[fransek/start](https://github.com/fransek/start) template published as one
tree-shakable npm package; [`@fransek/create-start`](packages/create-start),
which scaffolds an app on it (`pnpm create @fransek/start`); and an
[example app](examples/app) that consumes it.

## Layout

- `packages/start` — the `@fransek/start` package. Every source file is its own
  entry point, so imports name the file that declares the thing
  (`@fransek/start/utils/promises`), the same way the template imports
  `#/lib/utils/promises`. ESM only.
- `packages/create-start` — the `@fransek/create-start` CLI. Its `template/`
  is the app it scaffolds, and a workspace member in its own right
  (`start-app-template`), so it is built and type-checked against the
  package like the example app. The CLI replaces its `workspace:*`
  dependency with the released version.
- `examples/app` — a minimal TanStack Start app that depends on the package
  through the workspace, for trying changes in a real app. It is also the
  reference for wiring an application up: the Vite plugin, `app.config.ts`
  with its `Register`, `app.translations.ts` and the server entry.

## Development

```bash
pnpm install
pnpm dev            # build the package, then watch it and run the example app on :3000
pnpm build          # build the packages
pnpm example:build  # build the packages and the example app
pnpm template:build # build the packages and the create-start template
pnpm test           # vitest
pnpm typecheck      # build, then typecheck the package and the example app
pnpm lint
pnpm check          # prettier --check
```

The example app resolves the package's built `dist`, exactly as a consumer
would, so it needs a build first; `pnpm dev` does that for you.

## Tooling

- [pnpm workspaces](https://pnpm.io/workspaces)
- [TypeScript](https://www.typescriptlang.org/)
- [Rollup](https://rollupjs.org/)
- [Vitest](https://vitest.dev/)
- [ESLint](https://eslint.org/)
- [Prettier](https://prettier.io/)
- [Husky](https://typicode.github.io/husky/#/) + [lint-staged](https://github.com/okonet/lint-staged)
- [Changesets](https://github.com/changesets/changesets)

## Releasing

Releases are automated by the [release workflow](.github/workflows/release.yml):

1. Add a changeset (`pnpm changeset`) in the pull request that changes a package.
2. When that pull request lands on `main`, the workflow opens or updates a **Version Packages** pull request.
3. Merging the **Version Packages** pull request bumps versions, updates the changelogs, builds the packages and publishes them to npm, along with the git tags and GitHub releases.

### First release

Trusted publishing can only be configured for a package that already exists on
npm, so the first version is published by hand. Once the **Version Packages**
pull request for it has merged (the release job will fail to publish, which is
expected this once), from an up-to-date `main`:

```bash
pnpm install && pnpm build
(cd packages/start && npm publish --access public --provenance=false)
(cd packages/create-start && npm publish --access public --provenance=false)
```

Provenance needs CI, hence `--provenance=false` this once. Then configure the
trusted publisher below; every later release goes through the workflow.

### Trusted publishing

The workflow authenticates with npm through [trusted publishing](https://docs.npmjs.com/trusted-publishers): GitHub Actions mints a short-lived OIDC token that is exchanged for a publish credential, so there is no `NPM_TOKEN` secret to store or rotate, and provenance is attached automatically.

Configure it once per package on npmjs.com, under **Settings → Trusted publisher**, with:

- Publisher: **GitHub Actions**
- Organization or user: the owner of this repository
- Repository: this repository
- Workflow filename: `release.yml`

The job that publishes needs the `id-token: write` permission and has to run on a GitHub-hosted runner — self-hosted runners cannot use trusted publishing. `changeset publish` publishes through `pnpm publish` in a pnpm workspace, so the workflows run pnpm 12, the first version with its own OIDC support.
