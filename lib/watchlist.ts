import "server-only";
import type { Collection } from "mongodb";
import { db } from "@/lib/db/mongodb";

/**
 * Watchlist data access. Callers must pass the *signed-in* user's id
 * (from lib/auth/session.ts); nothing here trusts a client-supplied id.
 *
 * Not cached: reads are per-user and must reflect adds/removes immediately.
 */

export type WatchlistEntry = {
    userId: string;
    symbol: string;
    company: string;
    addedAt: Date;
};

/** Caps Finnhub calls per watchlist page load (3 per stock, cached). */
export const WATCHLIST_MAX_ITEMS = 30;

const collection = (): Collection<WatchlistEntry> => db.collection<WatchlistEntry>("watchlist");

// createIndex is idempotent; run it once per server process.
let indexesReady: Promise<unknown> | null = null;
const ensureIndexes = () => {
    indexesReady ??= collection()
        .createIndexes([
            // One row per user+symbol; also serves "list by user" queries.
            { key: { userId: 1, symbol: 1 }, name: "watchlist_user_symbol_uidx", unique: true },
            { key: { userId: 1, addedAt: -1 }, name: "watchlist_user_added_idx" },
        ])
        .catch((error) => {
            indexesReady = null; // retry on the next call
            throw error;
        });
    return indexesReady;
};

export async function getWatchlist(userId: string): Promise<WatchlistEntry[]> {
    await ensureIndexes();
    return collection()
        .find({ userId }, { projection: { _id: 0 } })
        .sort({ addedAt: -1 })
        .limit(WATCHLIST_MAX_ITEMS)
        .toArray();
}

export async function isInWatchlist(userId: string, symbol: string): Promise<boolean> {
    await ensureIndexes();
    return (await collection().countDocuments({ userId, symbol }, { limit: 1 })) > 0;
}

export type AddResult = "added" | "already-added" | "limit-reached";

export async function addToWatchlist(userId: string, symbol: string, company: string): Promise<AddResult> {
    await ensureIndexes();
    if (await isInWatchlist(userId, symbol)) return "already-added";
    if ((await collection().countDocuments({ userId })) >= WATCHLIST_MAX_ITEMS) return "limit-reached";

    // Upsert so a double-click can't create duplicates (the unique index backs this up).
    const result = await collection().updateOne(
        { userId, symbol },
        { $setOnInsert: { userId, symbol, company, addedAt: new Date() } },
        { upsert: true },
    );
    return result.upsertedCount > 0 ? "added" : "already-added";
}

export async function removeFromWatchlist(userId: string, symbol: string): Promise<void> {
    await ensureIndexes();
    await collection().deleteOne({ userId, symbol });
}
