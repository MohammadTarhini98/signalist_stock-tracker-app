import "server-only";
import { cacheLife } from "next/cache";
import { POPULAR_STOCK_SYMBOLS } from "@/lib/constants";

/**
 * Minimal Finnhub REST client (https://finnhub.io/docs/api).
 *
 * Server-only: the API key never reaches the browser. It is sent in the
 * X-Finnhub-Token header rather than the query string so it stays out of URLs and logs.
 * Responses are cached with `use cache`, which keeps the free tier's
 * 60 requests/minute limit comfortable.
 */

const FINNHUB_BASE_URL = "https://finnhub.io/api/v1";
const POPULAR_STOCKS_LIMIT = 10;
const SEARCH_RESULTS_LIMIT = 15;

export type StockSearchResult = {
    symbol: string;
    name: string;
    exchange: string;
    type: string;
};

type FinnhubSymbolSearch = {
    count: number;
    result: { description: string; displaySymbol: string; symbol: string; type: string }[];
};

type FinnhubCompanyProfile = {
    name?: string;
    ticker?: string;
    exchange?: string;
};

export class FinnhubConfigError extends Error {}

export const isFinnhubConfigured = () => Boolean(process.env.FINNHUB_API_KEY);

async function finnhubGet<T>(path: string, params: Record<string, string>): Promise<T> {
    const apiKey = process.env.FINNHUB_API_KEY;
    if (!apiKey) throw new FinnhubConfigError("FINNHUB_API_KEY is not set");

    const url = new URL(`${FINNHUB_BASE_URL}${path}`);
    Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));

    const response = await fetch(url, {
        headers: { "X-Finnhub-Token": apiKey },
        signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) {
        throw new Error(`Finnhub ${path} failed with HTTP ${response.status}`);
    }
    return (await response.json()) as T;
}

/** Symbol search on US exchanges, limited to common stocks and ETFs. */
export async function searchSymbols(query: string): Promise<StockSearchResult[]> {
    "use cache";
    cacheLife("hours");

    const data = await finnhubGet<FinnhubSymbolSearch>("/search", { q: query, exchange: "US" });

    return (data.result ?? [])
        .filter((item) => item.type === "Common Stock" || item.type === "ETP")
        .slice(0, SEARCH_RESULTS_LIMIT)
        .map((item) => ({
            symbol: item.symbol.toUpperCase(),
            name: item.description,
            exchange: "US",
            type: item.type === "ETP" ? "ETF" : "Stock",
        }));
}

/** Shown before the user types anything. Company profiles change rarely, so cache for a day. */
export async function getPopularStocks(): Promise<StockSearchResult[]> {
    "use cache";
    cacheLife("days");

    const symbols = POPULAR_STOCK_SYMBOLS.slice(0, POPULAR_STOCKS_LIMIT);
    const profiles = await Promise.allSettled(
        symbols.map((symbol) => finnhubGet<FinnhubCompanyProfile>("/stock/profile2", { symbol })),
    );

    // Throw rather than cache an empty list for a day when every request failed (e.g. bad key).
    const firstFailure = profiles.find((result) => result.status === "rejected");
    if (firstFailure && profiles.every((result) => result.status === "rejected")) {
        throw firstFailure.reason;
    }

    return profiles.flatMap((result, index) => {
        if (result.status !== "fulfilled" || !result.value.name) return [];
        const symbol = symbols[index];
        return [{
            symbol,
            name: result.value.name,
            exchange: result.value.exchange ?? "US",
            type: "Stock",
        }];
    });
}
