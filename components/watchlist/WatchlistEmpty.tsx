'use client'

import { Search, Star } from "lucide-react";
import { openStockSearch } from "@/components/SearchCommand";

/** Empty state. Opens the header's search dialog rather than mounting a second one. */
const WatchlistEmpty = () => (
    <section className="flex watchlist-empty-container">
        <div className="watchlist-empty">
            <Star className="watchlist-star" aria-hidden="true" />
            <h2 className="empty-title">Your watchlist is empty</h2>
            <p className="empty-description">
                Search for a stock and select &quot;Add to Watchlist&quot; on its page to track it here.
            </p>
            <button type="button" onClick={openStockSearch} className="search-btn">
                <Search className="h-4 w-4" />
                Search stocks
            </button>
        </div>
    </section>
);

export default WatchlistEmpty;
