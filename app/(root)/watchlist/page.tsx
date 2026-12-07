import { Suspense } from "react";
import type { Metadata } from "next";
import WatchlistEmpty from "@/components/watchlist/WatchlistEmpty";
import WatchlistTable from "@/components/watchlist/WatchlistTable";
import { requireUser } from "@/lib/auth/session";
import { getWatchlist, WATCHLIST_MAX_ITEMS } from "@/lib/watchlist";

export const metadata: Metadata = { title: "Watchlist · Signalist" };

/** Reads the session and the user's watchlist, so it streams in behind Suspense. */
async function WatchlistContent() {
    const user = await requireUser();
    const entries = await getWatchlist(user.id);

    if (entries.length === 0) return <WatchlistEmpty />;

    return (
        <section className="watchlist space-y-6">
            <div className="flex items-baseline justify-between gap-4">
                <h2 className="watchlist-title">Watchlist</h2>
                <p className="text-sm text-gray-500">
                    {entries.length} of {WATCHLIST_MAX_ITEMS} · prices refresh about every minute
                </p>
            </div>
            <WatchlistTable entries={entries} />
        </section>
    );
}

const WatchlistSkeleton = () => (
    <section className="space-y-6" aria-busy="true">
        <div className="h-8 w-40 rounded bg-gray-800 animate-pulse" />
        <div className="h-64 rounded-lg bg-gray-800 animate-pulse" />
    </section>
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
