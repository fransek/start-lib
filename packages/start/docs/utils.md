# Utilities

`@fransek/start/utils`

## Tracked promises

React's `use()` reads `status`, `value` and `reason` off a promise to decide
whether it can render or has to suspend. A plain promise has none, so React
suspends the first time it sees one, even if it settled long ago, and the
fallback flashes. Tagging the promise early lets a settled one render in the
same pass. The package's [caches](cache.md) and
[loader data](api.md#loader-data) are built on this.

```ts
import { mapTracked, track } from "@fransek/start/utils";

const profile = track(fetchProfile(id));
const name = mapTracked(profile, (p) => p.name);
```

- `track(promise)`: tags a promise in place and returns the same object. Call
  it as close as possible to where the promise is made, and pass that object
  on.
- `fulfilled(value)` and `rejected(reason)`: already-settled tracked promises.
- `mapTracked(source, fn)`: maps a tracked promise, carrying a settled state
  over synchronously, where `source.then(fn)` would be pending. It returns a
  new object each call, so call it once, not during render.
- `Tracked<T>`: the type.
