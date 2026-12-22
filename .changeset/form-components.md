---
"@fransek/start": minor
"@fransek/create-start": minor
---

New `@fransek/start/form` area: form components that bind a `@fransek/form` field to its `@fransek/ui` control, so a form uses one component per control instead of a `Field` with a render prop. There is one each for `Input`, `Textarea`, `NumberField`, `OTPField`, `Checkbox`, `CheckboxGroup`, `RadioGroup`, `Switch`, `Slider`, `Select`, `Combobox` and `Autocomplete`, named `FormInput` and so on, and `useFormControl` binds a control of your own the same way. `@fransek/form` is a new optional peer dependency, needed only by apps that import the area.

The templates' forms use `FormInput`. Their fields are now read-only while the form submits.
