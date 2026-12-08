import "server-only";
import { randomUUID } from "node:crypto";
import type { Collection } from "mongodb";
import { db } from "@/lib/db/mongodb";
import type { AlertCondition } from "@/lib/validation/alert";

/**
 * Price alert data access. Callers must pass the *signed-in* user's id
 * (from lib/auth/session.ts); every query is scoped by userId, so one user
 * can never read or change another user's alerts, even with a guessed id.
 *
 * Alerts are one-shot: when the background checker (Inngest milestone)
 * finds the condition met it sets `triggeredAt`; editing an alert re-arms it.
 */

type PriceAlertDocument = {
    _id: string;
    userId: string;
    symbol: string;
    company: string;
    /** User-chosen name; "" means "use the generated default" so it never goes stale after an edit. */
    name: string;
    condition: AlertCondition;
    threshold: number;
    createdAt: Date;
    updatedAt: Date;
    triggeredAt: Date | null;
};

export type PriceAlert = Omit<PriceAlertDocument, "_id" | "userId"> & {
    id: string;
    /** What the user typed ("" if none), for prefilling the edit form. `name` is the display name. */
    customName: string;
};

export type AlertFields = {
    name: string;
    condition: AlertCondition;
    threshold: number;
};

/** Keeps the quote lookups for the alerts panel within Finnhub's free tier. */
export const ALERTS_MAX_PER_USER = 30;

const collection = (): Collection<PriceAlertDocument> => db.collection<PriceAlertDocument>("price_alerts");

let indexesReady: Promise<unknown> | null = null;
const ensureIndexes = () => {
    indexesReady ??= collection()
        .createIndexes([
            { key: { userId: 1, createdAt: -1 }, name: "alerts_user_created_idx" },
            // For the background checker: armed alerts grouped by symbol.
            { key: { triggeredAt: 1, symbol: 1 }, name: "alerts_armed_symbol_idx" },
        ])
        .catch((error) => {
            indexesReady = null; // retry on the next call
            throw error;
        });
    return indexesReady;
};

const toPriceAlert = (doc: PriceAlertDocument): PriceAlert => ({
    id: doc._id,
    symbol: doc.symbol,
    company: doc.company,
    name: doc.name || defaultAlertName(doc.symbol, doc.condition, doc.threshold),
    customName: doc.name,
    condition: doc.condition,
    threshold: doc.threshold,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    triggeredAt: doc.triggeredAt,
});

const defaultAlertName = (symbol: string, condition: AlertCondition, threshold: number) =>
    `${symbol} ${condition} $${threshold}`;

/** True when the latest price satisfies the alert's condition. */
export const isAlertConditionMet = (alert: Pick<PriceAlert, "condition" | "threshold">, price: number) =>
    alert.condition === "above" ? price >= alert.threshold : price <= alert.threshold;

export async function getAlerts(userId: string): Promise<PriceAlert[]> {
    await ensureIndexes();
    const documents = await collection()
        .find({ userId })
        .sort({ createdAt: -1 })
        .limit(ALERTS_MAX_PER_USER)
        .toArray();
    return documents.map(toPriceAlert);
}

export type CreateAlertResult = { status: "created"; id: string } | { status: "limit-reached" };

export async function createAlert(
    userId: string,
    symbol: string,
    company: string,
    fields: AlertFields,
): Promise<CreateAlertResult> {
    await ensureIndexes();
    if ((await collection().countDocuments({ userId })) >= ALERTS_MAX_PER_USER) {
        return { status: "limit-reached" };
    }

    const now = new Date();
    const id = randomUUID();
    await collection().insertOne({
        _id: id,
        userId,
        symbol,
        company,
        name: fields.name,
        condition: fields.condition,
        threshold: fields.threshold,
        createdAt: now,
        updatedAt: now,
        triggeredAt: null,
    });
    return { status: "created", id };
}

/** Updates and re-arms an alert. Returns false if it doesn't exist or isn't the user's. */
export async function updateAlert(userId: string, id: string, fields: AlertFields): Promise<boolean> {
    await ensureIndexes();
    const result = await collection().updateOne(
        { _id: id, userId },
        {
            $set: {
                name: fields.name,
                condition: fields.condition,
                threshold: fields.threshold,
                updatedAt: new Date(),
                triggeredAt: null,
            },
        },
    );
    return result.matchedCount > 0;
}

export async function deleteAlert(userId: string, id: string): Promise<boolean> {
    await ensureIndexes();
    const result = await collection().deleteOne({ _id: id, userId });
    return result.deletedCount > 0;
}
