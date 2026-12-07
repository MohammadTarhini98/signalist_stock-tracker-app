'use client'

import { useOptimistic, useState, useTransition } from "react";
import { Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { addToWatchlist, removeFromWatchlist } from "@/lib/actions/watchlist.actions";
import { cn } from "@/lib/utils";

type WatchlistButtonProps = {
    symbol: string;
    initialIsAdded: boolean;
};

/**
 * Add/remove toggle for the stock page. Flips immediately (optimistic) and
 * snaps back with an error toast if the server rejects the change.
 */
const WatchlistButton = ({ symbol, initialIsAdded }: WatchlistButtonProps) => {
    const [isAdded, setIsAdded] = useState(initialIsAdded);
    const [optimisticIsAdded, setOptimisticIsAdded] = useOptimistic(isAdded);
    const [isPending, startTransition] = useTransition();

    const toggle = () =>
        startTransition(async () => {
            const next = !isAdded;
            setOptimisticIsAdded(next);

            const result = next ? await addToWatchlist(symbol) : await removeFromWatchlist(symbol);
            if (!result.success) {
                toast.error(result.error);
                return; // optimistic state reverts when the transition ends
            }
            setIsAdded(next);
            toast.success(next ? `${symbol} added to your watchlist` : `${symbol} removed from your watchlist`);
        });

    return (
        <Button
            type="button"
            onClick={toggle}
            disabled={isPending}
            aria-pressed={optimisticIsAdded}
            className={cn("watchlist-btn", optimisticIsAdded && "watchlist-remove")}
        >
            {optimisticIsAdded ? <Trash2 className="h-5 w-5 mr-2" /> : <Star className="h-5 w-5 mr-2" />}
            {optimisticIsAdded ? "Remove from Watchlist" : "Add to Watchlist"}
        </Button>
    );
};

export default WatchlistButton;
