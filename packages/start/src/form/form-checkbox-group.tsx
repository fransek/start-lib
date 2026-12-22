import type { UseFieldOptions } from "@fransek/form";
import type { CheckboxGroupProps } from "@fransek/ui/checkbox-group";
import { CheckboxGroup } from "@fransek/ui/checkbox-group";
import type { BoundProps } from "./use-form-control";
import { focusFirst, useFormControl } from "./use-form-control";

export type FormCheckboxGroupProps = Omit<CheckboxGroupProps, BoundProps> &
  UseFieldOptions<string[]>;

/**
 * `CheckboxGroup` bound to a form field, which holds the values of the ticked
 * boxes. Its children are plain `Checkbox`es, each with a `value`.
 */
export function FormCheckboxGroup(props: FormCheckboxGroupProps) {
  const { value, handleChange, focusRef, controlProps } = useFormControl(props);

  return (
    <CheckboxGroup
      {...controlProps}
      value={value}
      onValueChange={handleChange}
      ref={focusFirst(focusRef, '[role="checkbox"]')}
    />
  );
}
