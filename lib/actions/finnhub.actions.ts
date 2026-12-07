'use server'

import { getCurrentUser } from "@/lib/auth/session";
import {
    getPopularStocks,
    isFinnhubConfigured,
    searchSymbols,
    type StockSearchResult,
} from "@/lib/finnhub";

export type SearchStocksResult =
    | { success: true; stocks: StockSearchResult[] }
    | { success: false; error: string };

const MAX_QUERY_LENGTH = 50;

/**
 * Stock search for the Ctrl+K dialog. An empty query returns popular stocks.
 * Signed-in users only, so anonymous traffic can't burn through the Finnhub quota.
 */
export async function searchStocks(query: string): Promise<SearchStocksResult> {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: "Please sign in to search." };

    // Checked here, not by catching FinnhubConfigError: errors thrown inside a
    // `use cache` function cross the cache boundary as plain Errors, so instanceof fails.
    if (!isFinnhubConfigured()) {
        return { success: false, error: "Search is not configured: FINNHUB_API_KEY is missing." };
    }

    const trimmed = typeof query === "string" ? query.trim().slice(0, MAX_QUERY_LENGTH) : "";

    try {
        const stocks = trimmed ? await searchSymbols(trimmed) : await getPopularStocks();
        return { success: true, stocks };
    } catch (error) {
        console.error("searchStocks failed", error);
        return { success: false, error: "Search is unavailable right now. Please try again." };
    }
}
