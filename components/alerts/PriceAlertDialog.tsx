'use client'

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { BellPlus, Pencil } from "lucide-react";
import { toast } from "sonner";
import InputField from "@/components/forms/InputField";
import SelectField from "@/components/forms/SelectField";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { createAlert, updateAlert } from "@/lib/actions/alert.actions";
import { formatPrice } from "@/lib/format";
import {
    ALERT_CONDITION_OPTIONS,
    alertFormSchema,
    type AlertCondition,
    type AlertFormInput,
} from "@/lib/validation/alert";

type EditableAlert = {
    id: string;
    name: string;
    condition: AlertCondition;
    threshold: number;
};

type PriceAlertDialogProps = {
    symbol: string;
    company: string;
    /** Shown as a hint next to the target price. */
    currentPrice?: number | null;
    /** row: compact button in the watchlist table; page: full-width button on the stock page; edit: icon button on an alert. */
    variant: "row" | "page" | "edit";
    /** Required when variant is "edit". */
    alert?: EditableAlert;
};

const TRIGGERS = {
    row: { className: "add-alert", label: "Add Alert", icon: null },
    page: {
        // Not .add-alert: its w-fit would win over w-full here.
        className:
            "h-11 w-full cursor-pointer rounded border border-yellow-600/30 bg-transparent text-base font-semibold text-yellow-500 hover:bg-yellow-500/10 hover:text-yellow-500",
        label: "Create Price Alert",
        icon: BellPlus,
    },
    edit: { className: "alert-update-btn", label: null, icon: Pencil },
} as const;

const PriceAlertDialog = ({ symbol, company, currentPrice, variant, alert }: PriceAlertDialogProps) => {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const isEdit = variant === "edit" && alert !== undefined;

    const defaultValues: AlertFormInput = isEdit
        ? { name: alert.name, condition: alert.condition, threshold: String(alert.threshold) }
        : { name: "", condition: "above", threshold: "" };

    const {
        register,
        control,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<AlertFormInput>({
        resolver: zodResolver(alertFormSchema),
        defaultValues,
        mode: "onBlur",
    });

    const onOpenChange = (next: boolean) => {
        if (next) reset(defaultValues); // start from the saved values each time
        setOpen(next);
    };

    const onSubmit = async (data: AlertFormInput) => {
        const result = isEdit ? await updateAlert(alert.id, data) : await createAlert(symbol, data);
        if (!result.success) {
            toast.error(result.error);
            return;
        }
        toast.success(isEdit ? "Alert updated" : `Alert created for ${symbol}`);
        setOpen(false);
        router.refresh(); // re-render the server-side alerts list
    };

    const trigger = TRIGGERS[variant];
    const TriggerIcon = trigger.icon;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogTrigger
                render={
                    <Button
                        type="button"
                        variant="ghost"
                        size={trigger.label ? "default" : "icon"}
                        className={trigger.className}
                        aria-label={trigger.label ? undefined : `Edit alert for ${symbol}`}
                    />
                }
            >
                {TriggerIcon && <TriggerIcon className="h-4 w-4" />}
                {trigger.label}
            </DialogTrigger>

            <DialogContent className="alert-dialog">
                <DialogHeader>
                    <DialogTitle className="alert-title">{isEdit ? "Edit Price Alert" : "Create Price Alert"}</DialogTitle>
                    <DialogDescription className="text-gray-400">
                        {company} ({symbol})
                        {typeof currentPrice === "number" && <> · now {formatPrice(currentPrice)}</>}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
                    <InputField
                        name="name"
                        label="Alert name (optional)"
                        placeholder={`e.g. ${symbol} breakout`}
                        autoComplete="off"
                        registration={register("name")}
                        error={errors.name}
                    />
                    <SelectField
                        name="condition"
                        label="Condition"
                        placeholder="Choose a condition"
                        options={ALERT_CONDITION_OPTIONS}
                        control={control}
                    />
                    <InputField
                        name="threshold"
                        label="Target price (USD)"
                        placeholder={typeof currentPrice === "number" ? currentPrice.toFixed(2) : "e.g. 185.50"}
                        autoComplete="off"
                        inputMode="decimal"
                        registration={register("threshold")}
                        error={errors.threshold}
                    />

                    <Button type="submit" disabled={isSubmitting} className="yellow-btn w-full">
                        {isSubmitting ? "Saving…" : isEdit ? "Save Changes" : "Create Alert"}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default PriceAlertDialog;
