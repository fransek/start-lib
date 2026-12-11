---
"@fransek/start": minor
"@fransek/create-start": minor
---

Protect a page with `requireSession` from `@fransek/start/auth`: in a route's `beforeLoad` it answers the signed-in user, or redirects a signed-out visitor to sign in with the page they asked for as the return path. `returnPath` reads that path back on the sign-in page and accepts only a path on this site, so it cannot be used as an open redirect. The full template uses both: its new account page (linked from the user's email in the header) sends a signed-out visitor through sign-in and back, and the sign-in page keeps the return path when switching to sign-up.
