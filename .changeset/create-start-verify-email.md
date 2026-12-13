---
"@fransek/create-start": minor
---

The full template's email verification link lands on a new `/verify-email` page, which says whether the address was verified (and the user signed in) or the link had expired, instead of the home page. The sign-up and sign-in forms pass it to Better Auth as the link's `callbackURL`.
