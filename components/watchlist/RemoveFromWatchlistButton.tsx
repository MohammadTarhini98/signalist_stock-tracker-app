'use client'

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { removeFromWatchlist } from "@/lib/actions/watchlist.actions";

const RemoveFromWatchlistButton = ({ symbol }: { symbol: string }) => {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    const remove = () =>
        startTransition(async () => {
            const result = await removeFromWatchlist(symbol);
            if (!result.success) {
                toast.error(result.error);
                return;
            }
            toast.success(`${symbol} removed from your watchlist`);
            router.refresh(); // re-render the server table without the row
        });

    return (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={remove}
            disabled={isPending}
            aria-label={`Remove ${symbol} from watchlist`}
            className="watchlist-icon-btn"
        >
            {isPending ? <Loader2 className="trash-icon animate-spin" /> : <Trash2 className="trash-icon" />}
        </Button>
    );
};

export default RemoveFromWatchlistButton;
