import type { UseFieldOptions } from "@fransek/form";
import type { InputProps } from "@fransek/ui/input";
import { Input } from "@fransek/ui/input";
import type { BoundProps } from "./use-form-control";
import { useFormControl } from "./use-form-control";

export type FormInputProps = Omit<InputProps, BoundProps> &
  UseFieldOptions<string>;

/**
 * `Input` bound to a form field.
 *
 * @example
 * <FormInput
 *   label={t.email}
 *   type="email"
 *   state={email}
 *   onChange={setEmail}
 *   validation={{ onChange: zodValidator(schema.email) }}
 * />
 */
export function FormInput(props: FormInputProps) {
  const { value, handleChange, focusRef, readOnly, controlProps } =
    useFormControl(props);

  return (
    <Input
      {...controlProps}
      value={value}
      onValueChange={handleChange}
      ref={focusRef}
      readOnly={readOnly}
    />
  );
}
