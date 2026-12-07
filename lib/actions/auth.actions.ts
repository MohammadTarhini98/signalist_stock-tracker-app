'use server'

import { headers } from "next/headers";
import { APIError } from "better-auth/api";
import { auth } from "@/lib/auth/auth";
import { signInSchema, signUpSchema, type SignInInput, type SignUpInput } from "@/lib/validation/auth";

export type ActionResult = { success: true } | { success: false; error: string };

const toErrorMessage = (error: unknown, fallback: string): string => {
    if (error instanceof APIError) return error.body?.message ?? fallback;
    console.error(error);
    return fallback;
};

export async function signUpWithEmail(input: SignUpInput): Promise<ActionResult> {
    // Never trust client-side validation alone.
    const parsed = signUpSchema.safeParse(input);
    if (!parsed.success) {
        return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid sign-up details" };
    }

    const { fullName, ...rest } = parsed.data;
    try {
        await auth.api.signUpEmail({
            body: { name: fullName, ...rest },
            headers: await headers(),
        });
        return { success: true };
    } catch (error) {
        return { success: false, error: toErrorMessage(error, "Could not create your account. Please try again.") };
    }
}

export async function signInWithEmail(input: SignInInput): Promise<ActionResult> {
    const parsed = signInSchema.safeParse(input);
    if (!parsed.success) {
        return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid sign-in details" };
    }

    try {
        await auth.api.signInEmail({ body: parsed.data, headers: await headers() });
        return { success: true };
    } catch (error) {
        // Better Auth returns the same generic message for unknown email and wrong password.
        return { success: false, error: toErrorMessage(error, "Could not sign you in. Please try again.") };
    }
}

export async function signOut(): Promise<ActionResult> {
    try {
        await auth.api.signOut({ headers: await headers() });
        return { success: true };
    } catch (error) {
        return { success: false, error: toErrorMessage(error, "Could not sign you out. Please try again.") };
    }
}
