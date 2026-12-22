import type { UseFieldOptions } from "@fransek/form";
import { useField, useFormState } from "@fransek/form";
import type { FocusEvent } from "react";

/** The props a form component sets on its control from the field's state. */
export type BoundProps =
  | "value"
  | "defaultValue"
  | "onValueChange"
  | "onChange"
  | "errorMessage"
  | "invalid"
  | "isValidating"
  | "ref";

/** `BoundProps` for a control that is checked rather than given a value. */
export type BoundCheckedProps =
  | Exclude<BoundProps, "value" | "defaultValue">
  | "checked"
  | "defaultChecked"
  | "onCheckedChange";

interface ControlProps {
  onBlur?: (event: never) => void;
  readOnly?: boolean;
}

export interface UseFormControlOptions {
  /**
   * Marks the field as blurred only once React has rendered the event's other
   * updates. For a control that also changes its value on blur: the field
   * would otherwise write back the value from before that change.
   */
  deferBlur?: boolean;
}

/**
 * What the package's form components are built on: splits a component's props
 * into the options of `@fransek/form`'s `useField` and the control's own, and
 * wires the two together. Reach for it to bind a control of your own the same
 * way; for a one-off, `Field` and its render prop are enough.
 *
 * While the form submits the control is read-only rather than disabled. The
 * form validates after it marks itself as submitting, and a disabled control
 * could not take the focus it gives the first invalid field.
 *
 * @returns `controlProps` to spread on the control, and beside them what
 * controls name differently: the value, its change handler, the ref to the
 * element to focus on an error, and `readOnly`. `handleChange` ignores changes
 * while read-only, for a control that has no such prop.
 */
export function useFormControl<TValue, TProps extends object>(
  props: TProps & UseFieldOptions<TValue> & ControlProps,
  { deferBlur = false }: UseFormControlOptions = {},
) {
  const {
    state,
    onChange,
    validation,
    validationMode,
    debounceMs,
    skipAsyncValidationOnSubmit,
    onBlur,
    readOnly: readOnlyProp,
    ...rest
  } = props;
  const field = useField({
    state,
    onChange,
    validation,
    validationMode,
    debounceMs,
    skipAsyncValidationOnSubmit,
  });
  const { value, errorMessage, isValidating, focusRef } = field;
  const { isSubmitting } = useFormState();
  const readOnly = readOnlyProp || isSubmitting;

  return {
    value,
    focusRef,
    readOnly,
    handleChange: (next: TValue) => {
      if (!readOnly) field.handleChange(next);
    },
    controlProps: {
      ...(rest as Omit<
        TProps,
        keyof UseFieldOptions<TValue> | "onBlur" | "readOnly"
      >),
      errorMessage,
      invalid: !!errorMessage,
      isValidating,
      onBlur: (event: FocusEvent<HTMLElement>) => {
        // Blurs bubble, so a control made of several elements reports one for
        // every move between them; the field is left once focus leaves it all.
        if (!event.currentTarget.contains(event.relatedTarget)) {
          if (deferBlur) queueMicrotask(field.handleBlur);
          else field.handleBlur();
        }
        onBlur?.(event as never);
      },
    },
  };
}

/**
 * The ref for a control whose own element cannot be focused, such as a group:
 * hands the field the first element inside it that matches `selector`.
 *
 * Deliberately a new function on every render, which makes React call it again
 * each time: the elements inside may have changed since.
 */
export function focusFirst(
  focusRef: (element: HTMLElement | null) => void,
  selector: string,
) {
  return (element: HTMLElement | null) =>
    focusRef(element?.querySelector<HTMLElement>(selector) ?? null);
}
