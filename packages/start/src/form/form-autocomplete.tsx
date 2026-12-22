import type { UseFieldOptions } from "@fransek/form";
import type { AutocompleteProps } from "@fransek/ui/autocomplete";
import { Autocomplete } from "@fransek/ui/autocomplete";
import type { BoundProps } from "./use-form-control";
import { useFormControl } from "./use-form-control";

export type FormAutocompleteProps<TItem> = Omit<
  AutocompleteProps<TItem>,
  BoundProps
> &
  UseFieldOptions<string>;

/**
 * `Autocomplete` bound to a form field, which holds the text in the input. To
 * hold the item picked instead, use `FormCombobox`.
 */
export function FormAutocomplete<TItem>(props: FormAutocompleteProps<TItem>) {
  const { value, handleChange, focusRef, readOnly, controlProps } =
    useFormControl(props);

  return (
    <Autocomplete<TItem>
      {...controlProps}
      value={value}
      onValueChange={handleChange}
      ref={focusRef}
      readOnly={readOnly}
    />
  );
}
