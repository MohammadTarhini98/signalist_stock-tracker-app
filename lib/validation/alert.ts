import { z } from "zod";

/**
 * Price alert form schema, shared by the client form and the server actions
 * so both enforce the same rules. Fields are strings because they come
 * straight from form inputs; the server converts the threshold to a number.
 */

export const ALERT_CONDITIONS = ["above", "below"] as const;
export type AlertCondition = (typeof ALERT_CONDITIONS)[number];

export const ALERT_CONDITION_OPTIONS = [
    { value: "above", label: "Price rises above" },
    { value: "below", label: "Price falls below" },
] as const satisfies readonly { value: AlertCondition; label: string }[];

/** Up to 1,000,000 with at most 4 decimals (covers sub-dollar stocks). */
const THRESHOLD_PATTERN = /^\d{1,7}(\.\d{1,4})?$/;
export const ALERT_MAX_THRESHOLD = 1_000_000;

export const alertFormSchema = z.object({
    name: z.string().trim().max(60, "Keep the name under 60 characters"),
    condition: z.enum(ALERT_CONDITIONS, { error: "Choose a condition" }),
    threshold: z
        .string()
        .trim()
        .regex(THRESHOLD_PATTERN, "Enter a price like 185 or 185.50")
        .refine((value) => {
            const price = Number(value);
            return price > 0 && price <= ALERT_MAX_THRESHOLD;
        }, "Price must be greater than 0 and at most 1,000,000"),
});

export type AlertFormInput = z.infer<typeof alertFormSchema>;

/** Alert ids are UUIDs generated server-side. */
export const alertIdSchema = z.uuid();
