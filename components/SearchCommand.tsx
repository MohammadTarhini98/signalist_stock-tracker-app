'use client'

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search, TrendingUp } from "lucide-react";
import {
    Command,
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import { useDebounce } from "@/hooks/useDebounce";
import { searchStocks } from "@/lib/actions/finnhub.actions";
import type { StockSearchResult } from "@/lib/finnhub";
import { cn } from "@/lib/utils";

type SearchCommandProps = {
    /** "text" renders like a nav link (header); "button" renders the yellow CTA. */
    renderAs?: "text" | "button";
    label?: string;
    className?: string;
};

const OPEN_SEARCH_EVENT = "signalist:open-stock-search";

/**
 * Opens the search dialog from anywhere (e.g. the user menu, which unmounts its
 * contents on close and so can't host a dialog itself).
 */
export const openStockSearch = () => window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));

/**
 * Stock search dialog. Render exactly one instance per page (it lives in the
 * header): it owns the Ctrl+K / Cmd+K shortcut and the open event, and two
 * instances would toggle each other closed.
 */
const SearchCommand = ({ renderAs = "text", label = "Search", className }: SearchCommandProps) => {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    // Results plus the query they answer; `forQuery` lets loading be derived instead of stored.
    const [results, setResults] = useState<{
        forQuery: string | null;
        stocks: StockSearchResult[];
        error: string | null;
    }>({ forQuery: null, stocks: [], error: null });
    // Highlighted item. Controlled so it moves to the first result whenever the
    // list is replaced; otherwise Enter would target an item that no longer exists.
    const [selected, setSelected] = useState("");
    const debouncedQuery = useDebounce(query, 300);
    const { stocks, error } = results;
    // Loading while typing (before the debounce settles) or while the request is in flight.
    const loading = open && (results.forQuery !== debouncedQuery || query !== debouncedQuery);
    // Ignores responses that arrive after a newer request was sent.
    const latestRequest = useRef(0);

    // Ctrl+K / Cmd+K toggles the dialog from anywhere.
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                setOpen((isOpen) => !isOpen);
            }
        };
        const onOpenRequest = () => setOpen(true);

        window.addEventListener("keydown", onKeyDown);
        window.addEventListener(OPEN_SEARCH_EVENT, onOpenRequest);
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener(OPEN_SEARCH_EVENT, onOpenRequest);
        };
    }, []);

    useEffect(() => {
        if (!open) return;

        const requestId = ++latestRequest.current;
        searchStocks(debouncedQuery)
            .then((result) => {
                if (requestId !== latestRequest.current) return;
                setResults(
                    result.success
                        ? { forQuery: debouncedQuery, stocks: result.stocks, error: null }
                        : { forQuery: debouncedQuery, stocks: [], error: result.error },
                );
                setSelected(result.success ? (result.stocks[0]?.symbol ?? "") : "");
            })
            .catch(() => {
                // Network failure or server error reaching the action itself.
                if (requestId !== latestRequest.current) return;
                setResults({ forQuery: debouncedQuery, stocks: [], error: "Search is unavailable right now. Please try again." });
            });
    }, [open, debouncedQuery]);

    const handleOpenChange = useCallback((isOpen: boolean) => {
        setOpen(isOpen);
        if (!isOpen) setQuery("");
    }, []);

    const goToStock = (symbol: string) => {
        handleOpenChange(false);
        router.push(`/stocks/${encodeURIComponent(symbol)}`);
    };

    // Describes the results on screen, which can lag the input while a request is in flight.
    const heading = results.forQuery?.trim() ? "Search results" : "Popular stocks";

    return (
        <>
            {renderAs === "button" ? (
                <button type="button" onClick={() => setOpen(true)} className={cn("search-btn", className)}>
                    <Search className="h-4 w-4" />
                    {label}
                </button>
            ) : (
                <button type="button" onClick={() => setOpen(true)} className={cn("search-text", className)}>
                    {label}
                </button>
            )}

            <CommandDialog
                open={open}
                onOpenChange={handleOpenChange}
                title="Search stocks"
                description="Search US stocks and ETFs by company name or ticker"
                className="search-dialog"
            >
                {/* Results come from the server, so cmdk's own filtering is disabled. */}
                <Command
                    shouldFilter={false}
                    value={selected}
                    onValueChange={setSelected}
                    className="bg-gray-800 p-0"
                >
                <div className="search-field">
                    <CommandInputWithLoader
                        value={query}
                        onValueChange={setQuery}
                        loading={loading}
                    />
                </div>

                <CommandList className="search-list scrollbar-hide-default">
                    {error ? (
                        <div className="search-list-empty">{error}</div>
                    ) : loading && stocks.length === 0 ? (
                        <div className="search-list-empty">Loading stocks…</div>
                    ) : (
                        <>
                            <CommandEmpty className="search-list-empty">No stocks found.</CommandEmpty>
                            {stocks.length > 0 && (
                                <CommandGroup>
                                    <div className="search-count">
                                        {heading} ({stocks.length})
                                    </div>
                                    {stocks.map((stock) => (
                                        <CommandItem
                                            key={stock.symbol}
                                            value={stock.symbol}
                                            onSelect={() => goToStock(stock.symbol)}
                                            className="search-item"
                                        >
                                            <div className="search-item-link">
                                                <TrendingUp className="h-4 w-4 text-gray-500" />
                                                <div className="flex-1">
                                                    <div className="search-item-name">{stock.name}</div>
                                                    <div className="text-sm text-gray-500">
                                                        {stock.symbol} | {stock.exchange} | {stock.type}
                                                    </div>
                                                </div>
                                            </div>
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            )}
                        </>
                    )}
                </CommandList>
                </Command>
            </CommandDialog>
        </>
    );
};

const CommandInputWithLoader = ({
    value,
    onValueChange,
    loading,
}: {
    value: string;
    onValueChange: (value: string) => void;
    loading: boolean;
}) => (
    <>
        <CommandInput
            value={value}
            onValueChange={onValueChange}
            placeholder="Search by company or ticker, e.g. Apple or AAPL"
            className="search-input"
            maxLength={50}
        />
        {loading && <Loader2 className="search-loader" aria-label="Loading" />}
    </>
);

export default SearchCommand;
