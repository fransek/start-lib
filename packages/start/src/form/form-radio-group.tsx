import type { UseFieldOptions } from "@fransek/form";
import type { RadioGroupProps } from "@fransek/ui/radio-group";
import { RadioGroup } from "@fransek/ui/radio-group";
import type { BoundProps } from "./use-form-control";
import { focusFirst, useFormControl } from "./use-form-control";

export type FormRadioGroupProps<TValue> = Omit<
  RadioGroupProps<TValue>,
  BoundProps
> &
  UseFieldOptions<TValue>;

/**
 * `RadioGroup` bound to a form field. Its children are plain `Radio`s, each
 * with a `value`; start from `null` for none selected.
 */
export function FormRadioGroup<TValue>(props: FormRadioGroupProps<TValue>) {
  const { value, handleChange, focusRef, readOnly, controlProps } =
    useFormControl(props);

  return (
    <RadioGroup<TValue>
      {...controlProps}
      value={value}
      onValueChange={handleChange}
      ref={focusFirst(focusRef, '[role="radio"]')}
      readOnly={readOnly}
    />
  );
}
