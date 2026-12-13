---
"@fransek/create-start": minor
---

The full template offers a password reset: a "Forgot your password?" link on the sign-in page (`?mode=forgot-password`) mails a reset link, which opens a new `/reset-password` page to choose a new password. The link shows only where the deployment can send email, which the form asks the server through a new `/api/auth-features` endpoint, since the Resend key is a secret. Its end-to-end tests run against a second, development-mode server, where email goes to the console.
