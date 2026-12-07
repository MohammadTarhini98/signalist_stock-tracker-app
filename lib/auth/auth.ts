import "server-only";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import { db, mongoClient } from "@/lib/db/mongodb";
import {
    countrySchema,
    investmentGoalSchema,
    preferredIndustrySchema,
    riskToleranceSchema,
} from "@/lib/validation/auth";

if (!process.env.BETTER_AUTH_SECRET) {
    throw new Error("BETTER_AUTH_SECRET is not set. Generate one with: openssl rand -base64 32");
}

export const auth = betterAuth({
    appName: "Signalist",
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,

    database: mongodbAdapter(db, {
        client: mongoClient,
        // Multi-document transactions need a replica set (Atlas, or the local
        // docker-compose.yml, which runs a single-node replica set).
        transaction: process.env.MONGODB_TRANSACTIONS !== "false",
    }),

    emailAndPassword: {
        enabled: true,
        minPasswordLength: 8,
        maxPasswordLength: 128,
        autoSignIn: true,
        // No mail transport yet. Turn this on once email sending lands with Inngest.
        requireEmailVerification: false,
    },

    // Investment profile collected at sign-up. Validated here as well as in the
    // form, because /api/auth/sign-up/email can be called directly.
    user: {
        additionalFields: {
            country: { type: "string", required: true, input: true, validator: { input: countrySchema } },
            investmentGoals: { type: "string", required: true, input: true, validator: { input: investmentGoalSchema } },
            riskTolerance: { type: "string", required: true, input: true, validator: { input: riskToleranceSchema } },
            preferredIndustry: { type: "string", required: true, input: true, validator: { input: preferredIndustrySchema } },
        },
    },

    session: {
        expiresIn: 60 * 60 * 24 * 7, // 7 days
        updateAge: 60 * 60 * 24, // refresh expiry at most once a day
    },

    // Must be the last plugin: lets Server Actions set Better Auth's cookies.
    plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
