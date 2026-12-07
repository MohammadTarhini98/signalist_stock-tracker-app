'use server'

import { getCurrentUser } from "@/lib/auth/session";
import { getCompanyProfile, isFinnhubConfigured } from "@/lib/finnhub";
import { symbolSchema } from "@/lib/validation/stock";
import * as watchlist from "@/lib/watchlist";

export type WatchlistActionResult = { success: true } | { success: false; error: string };

/**
 * Both actions re-check the session themselves: a Server Action is a public
 * endpoint, so the caller's UI state proves nothing.
 */

export async function addToWatchlist(rawSymbol: string): Promise<WatchlistActionResult> {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: "Please sign in to use your watchlist." };

    const parsed = symbolSchema.safeParse(rawSymbol);
    if (!parsed.success) return { success: false, error: "Invalid stock symbol." };
    const symbol = parsed.data;

    try {
        // Company name comes from Finnhub, not the client, so it can't be spoofed.
        const profile = isFinnhubConfigured() ? await getCompanyProfile(symbol).catch(() => null) : null;

        const result = await watchlist.addToWatchlist(user.id, symbol, profile?.name ?? symbol);
        if (result === "limit-reached") {
            return {
                success: false,
                error: `Your watchlist is full (${watchlist.WATCHLIST_MAX_ITEMS} stocks). Remove one to add another.`,
            };
        }
        return { success: true };
    } catch (error) {
        console.error("addToWatchlist failed", error);
        return { success: false, error: "Could not update your watchlist. Please try again." };
    }
}

export async function removeFromWatchlist(rawSymbol: string): Promise<WatchlistActionResult> {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: "Please sign in to use your watchlist." };

    const parsed = symbolSchema.safeParse(rawSymbol);
    if (!parsed.success) return { success: false, error: "Invalid stock symbol." };

    try {
        await watchlist.removeFromWatchlist(user.id, parsed.data);
        return { success: true };
    } catch (error) {
        console.error("removeFromWatchlist failed", error);
        return { success: false, error: "Could not update your watchlist. Please try again." };
    }
}
