import type { UseFieldOptions } from "@fransek/form";
import type { SwitchProps } from "@fransek/ui/switch";
import { Switch } from "@fransek/ui/switch";
import type { BoundCheckedProps } from "./use-form-control";
import { useFormControl } from "./use-form-control";

export type FormSwitchProps = Omit<SwitchProps, BoundCheckedProps> &
  UseFieldOptions<boolean>;

/** `Switch` bound to a form field. */
export function FormSwitch(props: FormSwitchProps) {
  const { value, handleChange, focusRef, readOnly, controlProps } =
    useFormControl(props);

  return (
    <Switch
      {...controlProps}
      checked={value}
      onCheckedChange={handleChange}
      ref={focusRef}
      readOnly={readOnly}
    />
  );
}
