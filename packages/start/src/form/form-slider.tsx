import type { UseFieldOptions } from "@fransek/form";
import type { SliderProps } from "@fransek/ui/slider";
import { Slider } from "@fransek/ui/slider";
import type { BoundProps } from "./use-form-control";
import { focusFirst, useFormControl } from "./use-form-control";

export type FormSliderProps<TValue extends number | number[]> = Omit<
  SliderProps,
  BoundProps
> &
  UseFieldOptions<TValue>;

/** `Slider` bound to a form field: a number, or an array of them for a range. */
export function FormSlider<TValue extends number | number[]>(
  props: FormSliderProps<TValue>,
) {
  const { value, handleChange, focusRef, controlProps } = useFormControl(props);

  return (
    <Slider
      {...controlProps}
      value={value}
      // A slider reports what it was given: a number, or as many as it had.
      onValueChange={(next) => handleChange(next as TValue)}
      ref={focusFirst(focusRef, "input")}
    />
  );
}
