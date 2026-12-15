---
"@fransek/start": minor
---

The RPC client and its companion are renamed. `client` from `@fransek/start/api` is now `api`, rooted at `/api`, so `client.api.todos.$get()` becomes `api.todos.$get()`; `ApiClient<T>` is its type. `invokeRPC` is now `resultOf`. The old names are no longer exported. The templates, docs and skills use the new names.
