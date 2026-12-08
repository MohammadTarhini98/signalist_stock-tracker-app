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
    logo?: string;
    /** Millions of USD */
    marketCapitalization?: number;
};

type FinnhubQuote = {
    /** Current price */
    c: number;
    /** Change */
    d: number | null;
    /** Percent change */
    dp: number | null;
    /** Unix seconds of the last trade; 0 when Finnhub has no data for the symbol */
    t: number;
};

type FinnhubBasicFinancials = {
    metric?: { peTTM?: number; peBasicExclExtraTTM?: number };
};

export type StockQuote = {
    price: number;
    change: number | null;
    changePercent: number | null;
};

export type CompanyProfile = {
    name: string;
    logo: string | null;
    /** USD (converted from Finnhub's millions) */
    marketCap: number | null;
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

/**
 * Latest price. The "minutes" profile revalidates about once a minute, so
 * prices are near-live without one Finnhub call per page view.
 * Returns null for symbols Finnhub has no quote for.
 */
export async function getQuote(symbol: string): Promise<StockQuote | null> {
    "use cache";
    cacheLife("minutes");

    const quote = await finnhubGet<FinnhubQuote>("/quote", { symbol });
    if (!quote.t) return null;
    return { price: quote.c, change: quote.d, changePercent: quote.dp };
}

/** Name, logo and market cap. Changes rarely, so cached for a day. */
export async function getCompanyProfile(symbol: string): Promise<CompanyProfile | null> {
    "use cache";
    cacheLife("days");

    const profile = await finnhubGet<FinnhubCompanyProfile>("/stock/profile2", { symbol });
    if (!profile.name) return null;
    return {
        name: profile.name,
        logo: profile.logo || null,
        marketCap: typeof profile.marketCapitalization === "number" ? profile.marketCapitalization * 1_000_000 : null,
    };
}

/** Trailing-twelve-month P/E ratio. Updates with earnings, so cached for hours. */
export async function getPeRatio(symbol: string): Promise<number | null> {
    "use cache";
    cacheLife("hours");

    const data = await finnhubGet<FinnhubBasicFinancials>("/stock/metric", { symbol, metric: "all" });
    const pe = data.metric?.peTTM ?? data.metric?.peBasicExclExtraTTM;
    return typeof pe === "number" && Number.isFinite(pe) ? pe : null;
}

type FinnhubNewsItem = {
    id: number;
    datetime: number;
    headline: string;
    summary: string;
    source: string;
    url: string;
};

export type NewsItem = {
    id: number;
    /** Unix seconds */
    datetime: number;
    headline: string;
    summary: string;
    source: string;
    url: string;
};

const toNewsItems = (items: FinnhubNewsItem[] | null, limit: number): NewsItem[] =>
    (Array.isArray(items) ? items : [])
        .filter((item) => item.headline && item.url)
        .sort((a, b) => b.datetime - a.datetime)
        .slice(0, limit)
        .map(({ id, datetime, headline, summary, source, url }) => ({ id, datetime, headline, summary, source, url }));

/**
 * Company news between two dates (YYYY-MM-DD, inclusive), newest first.
 * Cached for an hour, so many users with the same stock share one Finnhub call.
 */
export async function getCompanyNews(symbol: string, from: string, to: string, limit = 3): Promise<NewsItem[]> {
    "use cache";
    cacheLife("hours");

    const items = await finnhubGet<FinnhubNewsItem[]>("/company-news", { symbol, from, to });
    return toNewsItems(items, limit);
}

/** General market headlines, newest first. */
export async function getMarketNews(limit = 6): Promise<NewsItem[]> {
    "use cache";
    cacheLife("hours");

    const items = await finnhubGet<FinnhubNewsItem[]>("/news", { category: "general" });
    return toNewsItems(items, limit);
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
