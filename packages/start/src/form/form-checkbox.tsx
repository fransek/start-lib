import type { UseFieldOptions } from "@fransek/form";
import type { CheckboxProps } from "@fransek/ui/checkbox";
import { Checkbox } from "@fransek/ui/checkbox";
import type { BoundCheckedProps } from "./use-form-control";
import { useFormControl } from "./use-form-control";

export type FormCheckboxProps = Omit<CheckboxProps, BoundCheckedProps> &
  UseFieldOptions<boolean>;

/** `Checkbox` bound to a form field. */
export function FormCheckbox(props: FormCheckboxProps) {
  const { value, handleChange, focusRef, readOnly, controlProps } =
    useFormControl(props);

  return (
    <Checkbox
      {...controlProps}
      checked={value}
      onCheckedChange={handleChange}
      ref={focusRef}
      readOnly={readOnly}
    />
  );
}
