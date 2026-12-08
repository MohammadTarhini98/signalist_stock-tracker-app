import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PriceAlertDialog from "@/components/alerts/PriceAlertDialog";
import TradingViewWidget from "@/components/TradingViewWidgets";
import WatchlistButton from "@/components/WatchlistButton";
import { requireUser } from "@/lib/auth/session";
import { getCompanyProfile, getQuote, isFinnhubConfigured } from "@/lib/finnhub";
import { isInWatchlist } from "@/lib/watchlist";
import { normalizeSymbol as normalize, SYMBOL_PATTERN } from "@/lib/validation/stock";
import {
    BASELINE_WIDGET_CONFIG,
    CANDLE_CHART_WIDGET_CONFIG,
    COMPANY_FINANCIALS_WIDGET_CONFIG,
    COMPANY_PROFILE_WIDGET_CONFIG,
    SYMBOL_INFO_WIDGET_CONFIG,
    TECHNICAL_ANALYSIS_WIDGET_CONFIG,
} from "@/lib/constants";

type StockPageProps = { params: Promise<{ symbol: string }> };

const SCRIPT_BASE_URL = "https://s3.tradingview.com/external-embedding/embed-widget-";

/** Decodes the URL segment; a malformed escape (e.g. "%E0") yields "" so it 404s instead of throwing. */
const normalizeSymbol = (raw: string) => {
    try {
        return normalize(decodeURIComponent(raw));
    } catch {
        return "";
    }
};

/** Null instead of throwing, so a Finnhub hiccup never hides the action buttons. */
const optional = <T,>(load: () => Promise<T>): Promise<T | null> =>
    isFinnhubConfigured() ? load().catch(() => null) : Promise.resolve(null);

/** Reads the user's watchlist, so it streams in behind its own Suspense boundary. */
async function StockActions({ symbol }: { symbol: string }) {
    const user = await requireUser();
    const [added, profile, quote] = await Promise.all([
        isInWatchlist(user.id, symbol),
        optional(() => getCompanyProfile(symbol)),
        optional(() => getQuote(symbol)),
    ]);
    return (
        <div className="flex flex-col gap-3">
            <WatchlistButton symbol={symbol} initialIsAdded={added} />
            <PriceAlertDialog
                variant="page"
                symbol={symbol}
                company={profile?.name ?? symbol}
                currentPrice={quote?.price ?? null}
            />
        </div>
    );
}

export async function generateMetadata({ params }: StockPageProps): Promise<Metadata> {
    const symbol = normalizeSymbol((await params).symbol);
    return { title: `${SYMBOL_PATTERN.test(symbol) ? symbol : "Stock"} · Signalist` };
}

/** URL params are request-time data with cacheComponents, so they are read behind Suspense. */
async function StockDetails({ params }: StockPageProps) {
    const symbol = normalizeSymbol((await params).symbol);
    if (!SYMBOL_PATTERN.test(symbol)) notFound();

    return (
        <section className="grid stock-details-container">
            {/* Left: price and charts */}
            <div className="flex flex-col gap-6 xl:col-span-2">
                <TradingViewWidget
                    scriptUrl={`${SCRIPT_BASE_URL}symbol-info.js`}
                    config={SYMBOL_INFO_WIDGET_CONFIG(symbol)}
                    height={170}
                />
                <TradingViewWidget
                    scriptUrl={`${SCRIPT_BASE_URL}advanced-chart.js`}
                    config={CANDLE_CHART_WIDGET_CONFIG(symbol)}
                    className="custom-chart"
                    height={600}
                />
                <TradingViewWidget
                    scriptUrl={`${SCRIPT_BASE_URL}advanced-chart.js`}
                    config={BASELINE_WIDGET_CONFIG(symbol)}
                    className="custom-chart"
                    height={600}
                />
            </div>

            {/* Right: analysis and fundamentals */}
            <div className="flex flex-col gap-6">
                <Suspense fallback={<div className="h-[100px] rounded bg-gray-800 animate-pulse" aria-hidden="true" />}>
                    <StockActions symbol={symbol} />
                </Suspense>
                <TradingViewWidget
                    scriptUrl={`${SCRIPT_BASE_URL}technical-analysis.js`}
                    config={TECHNICAL_ANALYSIS_WIDGET_CONFIG(symbol)}
                    height={400}
                />
                <TradingViewWidget
                    scriptUrl={`${SCRIPT_BASE_URL}company-profile.js`}
                    config={COMPANY_PROFILE_WIDGET_CONFIG(symbol)}
                    height={440}
                />
                <TradingViewWidget
                    scriptUrl={`${SCRIPT_BASE_URL}financials.js`}
                    config={COMPANY_FINANCIALS_WIDGET_CONFIG(symbol)}
                    height={464}
                />
            </div>
        </section>
    );
}

const StockDetailsSkeleton = () => (
    <div className="grid stock-details-container" aria-busy="true">
        <div className="flex flex-col gap-6 xl:col-span-2">
            <div className="h-[170px] rounded-lg bg-gray-800 animate-pulse" />
            <div className="h-[600px] rounded-lg bg-gray-800 animate-pulse" />
        </div>
        <div className="flex flex-col gap-6">
            <div className="h-[400px] rounded-lg bg-gray-800 animate-pulse" />
        </div>
    </div>
);

export default function StockPage(props: StockPageProps) {
    return (
        <div className="flex min-h-screen p-4 md:p-6 lg:p-8">
            <Suspense fallback={<StockDetailsSkeleton />}>
                <StockDetails {...props} />
            </Suspense>
        </div>
    );
}
