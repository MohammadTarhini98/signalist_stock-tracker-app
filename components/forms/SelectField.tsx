'use client'

import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export type SelectOption = { value: string; label: string };

type SelectFieldProps<T extends FieldValues> = {
    name: Path<T>;
    label: string;
    placeholder: string;
    options: readonly SelectOption[];
    control: Control<T>;
};

const SelectField = <T extends FieldValues>({ name, label, placeholder, options, control }: SelectFieldProps<T>) => {
    const errorId = `${name}-error`;

    return (
        <Controller
            name={name}
            control={control}
            render={({ field, fieldState }) => (
                <div className="space-y-2">
                    <Label htmlFor={name} className="form-label">
                        {label}
                    </Label>
                    <Select
                        items={options}
                        value={field.value ?? null}
                        onValueChange={(value) => field.onChange(value ?? "")}
                        name={field.name}
                        inputRef={field.ref}
                    >
                        <SelectTrigger
                            id={name}
                            onBlur={field.onBlur}
                            aria-invalid={!!fieldState.error}
                            aria-describedby={fieldState.error ? errorId : undefined}
                            className="select-trigger"
                        >
                            <SelectValue placeholder={placeholder} />
                        </SelectTrigger>
                        <SelectContent className="bg-gray-800 border-gray-600 text-white max-h-72">
                            {options.map((option) => (
                                <SelectItem
                                    key={option.value}
                                    value={option.value}
                                    className="focus:bg-gray-600 focus:text-white"
                                >
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {fieldState.error && (
                        <p id={errorId} className="text-sm text-red-500">
                            {fieldState.error.message}
                        </p>
                    )}
                </div>
            )}
        />
    );
};

export default SelectField;
