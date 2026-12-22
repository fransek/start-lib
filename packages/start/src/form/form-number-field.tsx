import type { UseFieldOptions } from "@fransek/form";
import type { NumberFieldProps } from "@fransek/ui/number-field";
import { NumberField } from "@fransek/ui/number-field";
import type { BoundProps } from "./use-form-control";
import { focusFirst, useFormControl } from "./use-form-control";

export type FormNumberFieldProps = Omit<NumberFieldProps, BoundProps> &
  UseFieldOptions<number | null>;

/** `NumberField` bound to a form field, which is `null` while empty. */
export function FormNumberField(props: FormNumberFieldProps) {
  const { value, handleChange, focusRef, readOnly, controlProps } =
    // Leaving the field rounds its value to what `format` allows.
    useFormControl(props, { deferBlur: true });

  return (
    <NumberField
      {...controlProps}
      value={value}
      onValueChange={handleChange}
      ref={focusFirst(focusRef, "input")}
      readOnly={readOnly}
    />
  );
}
