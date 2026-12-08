import type { HTMLAttributes } from "react";
import type { FieldError, UseFormRegisterReturn } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type InputFieldProps = {
    name: string;
    label: string;
    placeholder?: string;
    type?: "text" | "email" | "password";
    autoComplete?: string;
    inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
    registration: UseFormRegisterReturn;
    error?: FieldError;
    disabled?: boolean;
};

const InputField = ({
    name,
    label,
    placeholder,
    type = "text",
    autoComplete,
    inputMode,
    registration,
    error,
    disabled,
}: InputFieldProps) => {
    const errorId = `${name}-error`;

    return (
        <div className="space-y-2">
            <Label htmlFor={name} className="form-label">
                {label}
            </Label>
            <Input
                id={name}
                type={type}
                placeholder={placeholder}
                autoComplete={autoComplete}
                inputMode={inputMode}
                disabled={disabled}
                aria-invalid={!!error}
                aria-describedby={error ? errorId : undefined}
                className={cn("form-input", { "opacity-50 cursor-not-allowed": disabled })}
                {...registration}
            />
            {error && (
                <p id={errorId} className="text-sm text-red-500">
                    {error.message}
                </p>
            )}
        </div>
    );
};

export default InputField;
