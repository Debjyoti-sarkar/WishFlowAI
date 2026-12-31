import React from "react";
import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";
import type { TextInputProps } from "react-native";
import { AppInput, type IconName, type TextInputRef } from "./ui";

/** AppInput bound to react-hook-form. */
export function FormInput<T extends FieldValues>({ control, name, label, icon, helper, ref, ...rest }: {
  control: Control<T>; name: Path<T>; label?: string; icon?: IconName; helper?: string; ref?: React.Ref<TextInputRef>;
} & Omit<TextInputProps, "value" | "onChangeText">) {
  return (
    <Controller control={control} name={name} render={({ field, fieldState }) => (
      <AppInput label={label} icon={icon} value={field.value ?? ""} onChangeText={field.onChange} onBlur={field.onBlur}
        error={fieldState.error?.message} helper={helper} ref={ref} {...rest} />
    )} />
  );
}
