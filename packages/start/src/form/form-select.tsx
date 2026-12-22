import type { UseFieldOptions } from "@fransek/form";
import type { SelectProps } from "@fransek/ui/select";
import { Select } from "@fransek/ui/select";
import type { BoundProps } from "./use-form-control";
import { useFormControl } from "./use-form-control";

type Item<TValue> = TValue extends readonly (infer TItem)[]
  ? TItem
  : NonNullable<TValue>;

export type FormSelectProps<TValue> = Omit<
  SelectProps<Item<TValue>, boolean>,
  BoundProps | "multiple"
> &
  UseFieldOptions<TValue> &
  ([TValue] extends [readonly unknown[]]
    ? { multiple: true }
    : { multiple?: false });

/**
 * `Select` bound to a form field. Start from `null` to show the placeholder
 * until something is picked; with `multiple` the field holds an array.
 */
export function FormSelect<TValue>(props: FormSelectProps<TValue>) {
  const { value, handleChange, focusRef, readOnly, controlProps } =
    useFormControl<TValue, FormSelectProps<TValue>>(props);
  const { onBlur } = controlProps;

  return (
    <Select
      {...(controlProps as object)}
      value={value}
      onValueChange={(next) => handleChange(next as TValue)}
      onBlur={(event) => {
        // Opening the list moves focus into it, which is not leaving the
        // field: an error would show before anything could be picked.
        if (event.currentTarget.getAttribute("aria-expanded") !== "true") {
          onBlur(event);
        }
      }}
      ref={focusRef}
      readOnly={readOnly}
    />
  );
}
