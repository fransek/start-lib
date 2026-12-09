# @fransek/start

The shared foundations of the [fransek/start](https://github.com/fransek/start)
template, as a package: errors and results, i18n, auth, the API seam, analytics
and the rest of the template's `src/lib`.

> Work in progress. The areas are being ported from the template one at a time,
> and nothing is published yet.

## Usage

Every source file is its own entry point. Import from the file that declares
the thing:

```ts
import { track } from "@fransek/start/utils/promises";
```

There are no barrel files, so a bundler only ever pulls in what you import.
The package is ESM only.
