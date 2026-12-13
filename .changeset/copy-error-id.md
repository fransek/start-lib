---
"@fransek/start": minor
---

Add a copy button under the error id. `DefaultErrorReference`, shown on the error card and in `toast.error`, now has a "Copy ID" button that copies the request id (or the error's own) to the clipboard and reads "Copied" for a moment once it has. `ToastOptions` now derives from `ToastAddOptions` in `@fransek/ui/toast`, so it takes that package's own toast options too. **Breaking:** `LibTranslations["shell"]` gains `copyId` and `idCopied`, the button's label before and after copying; an application that spells out its translations rather than spreading `englishTranslations` must add them.
