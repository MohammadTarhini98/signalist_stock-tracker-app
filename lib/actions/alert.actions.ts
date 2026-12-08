'use server'

import * as alerts from "@/lib/alerts";
import { getCurrentUser } from "@/lib/auth/session";
import { getCompanyProfile, isFinnhubConfigured } from "@/lib/finnhub";
import { alertFormSchema, alertIdSchema, type AlertFormInput } from "@/lib/validation/alert";
import { symbolSchema } from "@/lib/validation/stock";

export type AlertActionResult = { success: true } | { success: false; error: string };

const SIGNED_OUT: AlertActionResult = { success: false, error: "Please sign in to manage your alerts." };
const FAILED: AlertActionResult = { success: false, error: "Could not save your alert. Please try again." };

/**
 * Every action re-checks the session and re-validates its input: a Server
 * Action is a public endpoint, so neither the UI nor the form can be trusted.
 */

const parseFields = (input: AlertFormInput): alerts.AlertFields | null => {
    const parsed = alertFormSchema.safeParse(input);
    if (!parsed.success) return null;
    return { ...parsed.data, threshold: Number(parsed.data.threshold) };
};

export async function createAlert(rawSymbol: string, input: AlertFormInput): Promise<AlertActionResult> {
    const user = await getCurrentUser();
    if (!user) return SIGNED_OUT;

    const symbol = symbolSchema.safeParse(rawSymbol);
    if (!symbol.success) return { success: false, error: "Invalid stock symbol." };
    const fields = parseFields(input);
    if (!fields) return { success: false, error: "Please check the alert details." };

    try {
        // Company name comes from Finnhub, not the client, so it can't be spoofed.
        const profile = isFinnhubConfigured() ? await getCompanyProfile(symbol.data).catch(() => null) : null;

        const result = await alerts.createAlert(user.id, symbol.data, profile?.name ?? symbol.data, fields);
        if (result.status === "limit-reached") {
            return {
                success: false,
                error: `You have the maximum of ${alerts.ALERTS_MAX_PER_USER} alerts. Delete one to add another.`,
            };
        }
        return { success: true };
    } catch (error) {
        console.error("createAlert failed", error);
        return FAILED;
    }
}

export async function updateAlert(rawId: string, input: AlertFormInput): Promise<AlertActionResult> {
    const user = await getCurrentUser();
    if (!user) return SIGNED_OUT;

    const id = alertIdSchema.safeParse(rawId);
    if (!id.success) return { success: false, error: "Alert not found." };
    const fields = parseFields(input);
    if (!fields) return { success: false, error: "Please check the alert details." };

    try {
        const updated = await alerts.updateAlert(user.id, id.data, fields);
        return updated ? { success: true } : { success: false, error: "Alert not found." };
    } catch (error) {
        console.error("updateAlert failed", error);
        return FAILED;
    }
}

export async function deleteAlert(rawId: string): Promise<AlertActionResult> {
    const user = await getCurrentUser();
    if (!user) return SIGNED_OUT;

    const id = alertIdSchema.safeParse(rawId);
    if (!id.success) return { success: false, error: "Alert not found." };

    try {
        // Deleting an already-deleted alert is treated as success (idempotent).
        await alerts.deleteAlert(user.id, id.data);
        return { success: true };
    } catch (error) {
        console.error("deleteAlert failed", error);
        return { success: false, error: "Could not delete your alert. Please try again." };
    }
}
