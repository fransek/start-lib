---
"@fransek/create-start": patch
---

The full template's auth and reset-password stores no longer pass translated strings as an `AppError`'s description. That field goes to logs and analytics and is never shown, so a multi-locale app would have logged the same failure under a different description per visitor language. The stores now pass English literals, and the `signingIn`, `signingUp`, `requestingReset` and `resetting` keys are gone from the translation files.
