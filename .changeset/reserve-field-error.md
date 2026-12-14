---
"@fransek/create-start": patch
---

In the full template, clicking a form's submit button straight from an invalid field submits on the first click. The field's error used to appear on blur and push the button out from under the pointer, so the click was lost; the sign-up, sign-in and reset-password fields now hold one line of room for their error with a `reserve-field-error` utility in `src/styles.css`.
