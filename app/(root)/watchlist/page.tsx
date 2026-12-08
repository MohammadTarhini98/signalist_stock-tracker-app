import { Suspense } from "react";
import type { Metadata } from "next";
import AlertsList from "@/components/alerts/AlertsList";
import WatchlistEmpty from "@/components/watchlist/WatchlistEmpty";
import WatchlistTable from "@/components/watchlist/WatchlistTable";
import { ALERTS_MAX_PER_USER, getAlerts } from "@/lib/alerts";
import { requireUser } from "@/lib/auth/session";
import { getWatchlist, WATCHLIST_MAX_ITEMS } from "@/lib/watchlist";

export const metadata: Metadata = { title: "Watchlist · Signalist" };

/** Reads the session, watchlist and alerts, so it streams in behind Suspense. */
async function WatchlistContent() {
    const user = await requireUser();
    const [entries, alerts] = await Promise.all([getWatchlist(user.id), getAlerts(user.id)]);

    return (
        <div className="watchlist-container">
            <section className="watchlist">
                {entries.length === 0 ? (
                    <WatchlistEmpty />
                ) : (
                    <>
                        <div className="flex items-baseline justify-between gap-4">
                            <h2 className="watchlist-title">Watchlist</h2>
                            <p className="text-sm text-gray-500">
                                {entries.length} of {WATCHLIST_MAX_ITEMS} · prices refresh about every minute
                            </p>
                        </div>
                        <WatchlistTable entries={entries} />
                    </>
                )}
            </section>

            <section className="watchlist-alerts flex" aria-labelledby="alerts-title">
                <div className="flex w-full items-baseline justify-between gap-4">
                    <h2 id="alerts-title" className="watchlist-title">
                        Alerts
                    </h2>
                    <p className="text-sm text-gray-500">
                        {alerts.length} of {ALERTS_MAX_PER_USER}
                    </p>
                </div>
                <AlertsList alerts={alerts} />
            </section>
        </div>
    );
}

const WatchlistSkeleton = () => (
    <div className="watchlist-container" aria-busy="true">
        <div className="watchlist">
            <div className="h-8 w-40 rounded bg-gray-800 animate-pulse" />
            <div className="h-64 rounded-lg bg-gray-800 animate-pulse" />
        </div>
        <div className="watchlist-alerts flex">
            <div className="h-8 w-24 rounded bg-gray-800 animate-pulse" />
            <div className="h-64 w-full rounded-lg bg-gray-800 animate-pulse" />
        </div>
    </div>
);

export default function WatchlistPage() {
    return (
        <div className="flex min-h-screen flex-col p-4 md:p-6 lg:p-8">
            <Suspense fallback={<WatchlistSkeleton />}>
                <WatchlistContent />
            </Suspense>
        </div>
    );
}
