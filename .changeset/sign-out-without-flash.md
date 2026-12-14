---
"@fransek/start": patch
"@fransek/create-start": patch
---

Sign out without the next page flashing the old session. `useReloadSession` now has the root route reload the session during its navigation, for an app whose root route sets `shouldReload: shouldReloadSession` (new in `@fransek/start/auth`), so leaving the account page no longer renders home as signed in first. The full template's root route sets it, and its home page shows the signed-out hero without waiting for the todos.
