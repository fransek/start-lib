---
"@fransek/create-start": minor
---

Both templates manage module state with `dharma-core` and `dharma-react`. The header keeps its theme mode (and, in the full template, sign-out state) in a global store, and the full template's todos module moves its writes into a per-load store in `lib/store.ts` that ticks and deletes optimistically and rolls back on failure, instead of reloading the route after each change. The `start-module` skill shows how to write one.
