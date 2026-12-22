import type { UseFieldOptions } from "@fransek/form";
import type { OTPFieldProps } from "@fransek/ui/otp-field";
import { OTPField } from "@fransek/ui/otp-field";
import type { BoundProps } from "./use-form-control";
import { focusFirst, useFormControl } from "./use-form-control";

export type FormOTPFieldProps = Omit<OTPFieldProps, BoundProps> &
  UseFieldOptions<string>;

/** `OTPField` bound to a form field. */
export function FormOTPField(props: FormOTPFieldProps) {
  const { value, handleChange, focusRef, readOnly, controlProps } =
    useFormControl(props);

  return (
    <OTPField
      {...controlProps}
      value={value}
      onValueChange={handleChange}
      ref={focusFirst(focusRef, "input")}
      readOnly={readOnly}
    />
  );
}
