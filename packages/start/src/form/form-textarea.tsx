import type { UseFieldOptions } from "@fransek/form";
import type { TextareaProps } from "@fransek/ui/textarea";
import { Textarea } from "@fransek/ui/textarea";
import type { BoundProps } from "./use-form-control";
import { useFormControl } from "./use-form-control";

export type FormTextareaProps = Omit<TextareaProps, BoundProps> &
  UseFieldOptions<string>;

/** `Textarea` bound to a form field. */
export function FormTextarea(props: FormTextareaProps) {
  const { value, handleChange, focusRef, readOnly, controlProps } =
    useFormControl(props);

  return (
    <Textarea
      {...controlProps}
      value={value}
      onValueChange={handleChange}
      ref={focusRef}
      readOnly={readOnly}
    />
  );
}
