import Link from "next/link";
import PriceAlertDialog from "@/components/alerts/PriceAlertDialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import RemoveFromWatchlistButton from "@/components/watchlist/RemoveFromWatchlistButton";
import { getCompanyProfile, getPeRatio, getQuote, isFinnhubConfigured } from "@/lib/finnhub";
import { changeColor, formatChangePercent, formatMarketCap, formatPrice, formatRatio } from "@/lib/format";
import type { WatchlistEntry } from "@/lib/watchlist";

type WatchlistRow = WatchlistEntry & {
    price: number | null;
    changePercent: number | null;
    marketCap: number | null;
    peRatio: number | null;
};

/** A failed lookup shows "—" in that cell instead of failing the whole table. */
const settle = async <T,>(promise: Promise<T>): Promise<T | null> => {
    try {
        return await promise;
    } catch (error) {
        console.error("Watchlist market data lookup failed", error);
        return null;
    }
};

async function withMarketData(entry: WatchlistEntry): Promise<WatchlistRow> {
    if (!isFinnhubConfigured()) {
        return { ...entry, price: null, changePercent: null, marketCap: null, peRatio: null };
    }
    const [quote, profile, peRatio] = await Promise.all([
        settle(getQuote(entry.symbol)),
        settle(getCompanyProfile(entry.symbol)),
        settle(getPeRatio(entry.symbol)),
    ]);
    return {
        ...entry,
        price: quote?.price ?? null,
        changePercent: quote?.changePercent ?? null,
        marketCap: profile?.marketCap ?? null,
        peRatio,
    };
}

const HEADERS = ["Company", "Symbol", "Price", "Change", "Market Cap", "P/E Ratio", "Action"];

const WatchlistTable = async ({ entries }: { entries: WatchlistEntry[] }) => {
    const rows = await Promise.all(entries.map(withMarketData));

    return (
        <Table className="watchlist-table">
            <TableHeader>
                <TableRow className="table-header-row">
                    {HEADERS.map((header) => (
                        <TableHead key={header} className="table-header text-gray-400">
                            {header}
                        </TableHead>
                    ))}
                </TableRow>
            </TableHeader>
            <TableBody>
                {rows.map((row) => {
                    const href = `/stocks/${encodeURIComponent(row.symbol)}`;
                    return (
                        <TableRow key={row.symbol} className="table-row">
                            <TableCell className="table-cell pl-4">
                                <Link href={href} className="hover:text-yellow-500">
                                    {row.company}
                                </Link>
                            </TableCell>
                            <TableCell className="table-cell">
                                <Link href={href} className="hover:text-yellow-500">
                                    {row.symbol}
                                </Link>
                            </TableCell>
                            <TableCell className="table-cell">{formatPrice(row.price)}</TableCell>
                            <TableCell className={`table-cell ${changeColor(row.changePercent)}`}>
                                {formatChangePercent(row.changePercent)}
                            </TableCell>
                            <TableCell className="table-cell">{formatMarketCap(row.marketCap)}</TableCell>
                            <TableCell className="table-cell">{formatRatio(row.peRatio)}</TableCell>
                            <TableCell className="table-cell">
                                <div className="flex items-center gap-2">
                                    <PriceAlertDialog
                                        variant="row"
                                        symbol={row.symbol}
                                        company={row.company}
                                        currentPrice={row.price}
                                    />
                                    <RemoveFromWatchlistButton symbol={row.symbol} />
                                </div>
                            </TableCell>
                        </TableRow>
                    );
                })}
            </TableBody>
        </Table>
    );
};

export default WatchlistTable;
