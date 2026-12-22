# Forms

`@fransek/start/form`

One component per form control, each binding a
[`@fransek/form`](https://github.com/fransek/form#readme) field to its
`@fransek/ui` control. Without them, every field repeats the same wiring in a
`Field` render prop.

## Setup

Install `@fransek/form`, an optional peer dependency. There is nothing to turn
on.

## Usage

```tsx
import { createFieldState, Form } from "@fransek/form";
import { zodValidator } from "@fransek/form/zod";
import { FormInput } from "@fransek/start/form";

const [email, setEmail] = useState(createFieldState(""));

<Form noValidate onSubmit={save}>
  <FormInput
    label={t.email}
    type="email"
    state={email}
    onChange={setEmail}
    validation={{ onChange: zodValidator(schema.email) }}
  />
</Form>;
```

Each takes the options of `useField` (`state`, `onChange`, `validation`,
`validationMode`, `debounceMs`, `skipAsyncValidationOnSubmit`) and passes every
other prop to the control. The field sets the control's value, change handler,
`errorMessage`, `invalid`, `isValidating` and `ref`, so those are not accepted.

| Component           | The field holds                                               |
| ------------------- | ------------------------------------------------------------- |
| `FormInput`         | `string`                                                      |
| `FormTextarea`      | `string`                                                      |
| `FormOTPField`      | `string`                                                      |
| `FormAutocomplete`  | `string`, the text in the input                               |
| `FormNumberField`   | `number \| null`, `null` while empty                          |
| `FormSlider`        | `number`, or `number[]` for a range                           |
| `FormCheckbox`      | `boolean`                                                     |
| `FormSwitch`        | `boolean`                                                     |
| `FormCheckboxGroup` | `string[]`, the `value`s of the ticked `Checkbox`es inside it |
| `FormRadioGroup`    | the `value` of the picked `Radio` inside it                   |
| `FormSelect`        | the picked value, or an array of them with `multiple`         |
| `FormCombobox`      | the picked item or `null`, or an array with `multiple`        |

Start a radio group or select from `null` for nothing picked yet:
`createFieldState<Role | null>(null)`.

What they do beyond the wiring:

- **While the form submits, the control is read-only**, not disabled: a
  disabled control could not take the focus the form gives the first invalid
  field. `FormSlider` and `FormCheckboxGroup`, whose controls cannot be
  read-only, keep their value instead.
- **A group is left once focus leaves all of it**, not on each move between
  its elements, and opening a select's list is not leaving the select.
- **A failed submit focuses the first element of a group**, since the group
  itself cannot take focus.

## Other controls

`useFormControl` is what the components are built on. Use it to bind a control
of your own, or one that needs a dependency this package does not have, such
as `DatePicker`:

```tsx
import type { UseFieldOptions } from "@fransek/form";
import type { BoundProps } from "@fransek/start/form";
import { useFormControl } from "@fransek/start/form";
import type { DatePickerProps } from "@fransek/ui/date-picker";
import { DatePicker } from "@fransek/ui/date-picker";

type FormDatePickerProps = Omit<DatePickerProps, BoundProps> &
  UseFieldOptions<string>;

export function FormDatePicker(props: FormDatePickerProps) {
  const { value, handleChange, focusRef, readOnly, controlProps } =
    useFormControl(props);

  return (
    <DatePicker
      {...controlProps}
      value={value}
      onValueChange={handleChange}
      ref={focusRef}
      readOnly={readOnly}
    />
  );
}
```

For a control used once, `Field` and its render prop are enough.
