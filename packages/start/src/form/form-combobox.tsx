import type { UseFieldOptions } from "@fransek/form";
import type { ComboboxProps } from "@fransek/ui/combobox";
import { Combobox } from "@fransek/ui/combobox";
import type { JSX } from "react";
import type { BoundProps } from "./use-form-control";
import { useFormControl } from "./use-form-control";

/** One item at a time. The field is `null` while none is picked. */
export type FormComboboxProps<TItem> = Omit<
  ComboboxProps<TItem>,
  BoundProps | "multiple"
> &
  UseFieldOptions<TItem | null> & { multiple?: false };

/** Several items at a time. */
export type FormComboboxMultipleProps<TItem> = Omit<
  ComboboxProps<TItem, true>,
  BoundProps | "multiple"
> &
  UseFieldOptions<TItem[]> & { multiple: true };

/**
 * `Combobox` bound to a form field, which holds the item picked, or an array
 * of them with `multiple`.
 */
export function FormCombobox<TItem>(
  props: FormComboboxProps<TItem>,
): JSX.Element;
export function FormCombobox<TItem>(
  props: FormComboboxMultipleProps<TItem>,
): JSX.Element;
export function FormCombobox(
  props: FormComboboxProps<any> | FormComboboxMultipleProps<any>,
) {
  const { value, handleChange, focusRef, readOnly, controlProps } =
    useFormControl<any, object>(props);

  return (
    <Combobox<unknown, boolean>
      {...controlProps}
      value={value}
      onValueChange={handleChange}
      ref={focusRef}
      readOnly={readOnly}
    />
  );
}
