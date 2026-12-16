---
"@fransek/start": minor
"@fransek/create-start": minor
---

Move Better Auth initialization into the full template. **Breaking for auth-enabled apps:** copy the template's `src/auth` files, import `auth` and `authFeatures` from the local server module and `authClient` from the local browser module. The Vite plugin connects both instances to the existing session helpers. No database changes are required.
