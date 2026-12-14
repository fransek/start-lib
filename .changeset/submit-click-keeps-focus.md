---
"@fransek/create-start": patch
---

In the full template, clicking a form's submit button straight from an invalid field submits on the first click. The field's blur used to show its error and push the button out from under the pointer, so the click was lost; the sign-in, sign-up and reset-password submit buttons now keep focus in the field on mousedown.
