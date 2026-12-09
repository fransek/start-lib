# @fransek/start

## 0.2.0

### Minor Changes

- [#6](https://github.com/fransek/start-lib/pull/6) [`a6aecea`](https://github.com/fransek/start-lib/commit/a6aecea7198f48f3a8e51d53e891d01b476e7175) Thanks [@fransek](https://github.com/fransek)! - Add a barrel per area (`@fransek/start/error`, `@fransek/start/module`, …) alongside the per-file entry points. A barrel leaves out its area's server-only files, which the dev server would otherwise load in the browser; import those by path.

## 0.1.0

### Minor Changes

- [#3](https://github.com/fransek/start-lib/pull/3) [`e2437e5`](https://github.com/fransek/start-lib/commit/e2437e5b2dcbcb1e1885e033dcba794e1092cf26) Thanks [@fransek](https://github.com/fransek)! - First release: the `src/lib` of the fransek/start template as one tree-shakable package, with a Vite plugin (`@fransek/start/vite/plugin`) and a `Register` interface (`@fransek/start/app/register`) that connect it to an application's config, translations, Drizzle schema and API type.
