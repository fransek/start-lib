---
"@fransek/start": minor
---

Add a copy button beside the error id. `DefaultErrorReference`, shown on the error card and in `toast.error`, now has a button that copies the request id (or the error's own) to the clipboard and shows a check for a moment once it has. **Breaking:** `LibTranslations["shell"]` gains `copyId` and `idCopied`, the button's accessible name before and after copying; an application that spells out its translations rather than spreading `englishTranslations` must add them.
