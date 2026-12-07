import { z } from "zod";
import { countries } from "countries-list";
import {
    INVESTMENT_GOALS,
    PREFERRED_INDUSTRIES,
    RISK_TOLERANCE_OPTIONS,
} from "@/lib/constants";

/**
 * Validation rules shared by the sign-up/sign-in forms (client) and the
 * server actions and Better Auth config (server), so both sides enforce
 * exactly the same constraints.
 */

const valuesOf = <T extends { value: string }>(options: readonly T[]) =>
    options.map((option) => option.value) as [string, ...string[]];

export const investmentGoalSchema = z.enum(valuesOf(INVESTMENT_GOALS), {
    error: "Select an investment goal",
});
export const riskToleranceSchema = z.enum(valuesOf(RISK_TOLERANCE_OPTIONS), {
    error: "Select a risk tolerance",
});
export const preferredIndustrySchema = z.enum(valuesOf(PREFERRED_INDUSTRIES), {
    error: "Select a preferred industry",
});
/** ISO 3166-1 alpha-2 country code, e.g. "LB" or "US" */
export const countrySchema = z.enum(Object.keys(countries) as [string, ...string[]], {
    error: "Select a country",
});

const emailSchema = z.email("Enter a valid email address").trim().toLowerCase();

export const signInSchema = z.object({
    email: emailSchema,
    password: z.string().min(1, "Enter your password"),
});

export const signUpSchema = z.object({
    fullName: z.string().trim().min(2, "Enter your full name").max(100, "Name is too long"),
    email: emailSchema,
    // Length rules mirror Better Auth's emailAndPassword settings in lib/auth/auth.ts
    password: z
        .string()
        .min(8, "Password must be at least 8 characters")
        .max(128, "Password must be at most 128 characters"),
    country: countrySchema,
    investmentGoals: investmentGoalSchema,
    riskTolerance: riskToleranceSchema,
    preferredIndustry: preferredIndustrySchema,
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
