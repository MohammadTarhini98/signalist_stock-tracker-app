import Link from "next/link";
import DeleteAlertButton from "@/components/alerts/DeleteAlertButton";
import PriceAlertDialog from "@/components/alerts/PriceAlertDialog";
import { isAlertConditionMet, type PriceAlert } from "@/lib/alerts";
import { getQuote, isFinnhubConfigured } from "@/lib/finnhub";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

type AlertStatus = "triggered" | "met" | "watching";

const STATUS_BADGE: Record<AlertStatus, { label: string; className: string }> = {
    triggered: { label: "Triggered", className: "bg-yellow-500/15 text-yellow-500" },
    met: { label: "Condition met", className: "bg-green-500/15 text-green-500" },
    watching: { label: "Watching", className: "bg-gray-600/50 text-gray-400" },
};

/** One quote per distinct symbol (cached ~1 min); a failed lookup just shows "—". */
async function getPrices(symbols: string[]): Promise<Map<string, number | null>> {
    if (!isFinnhubConfigured()) return new Map();
    const unique = [...new Set(symbols)];
    const quotes = await Promise.all(
        unique.map((symbol) =>
            getQuote(symbol).catch((error) => {
                console.error("Alert quote lookup failed", error);
                return null;
            }),
        ),
    );
    return new Map(unique.map((symbol, index) => [symbol, quotes[index]?.price ?? null]));
}

const statusOf = (alert: PriceAlert, price: number | null): AlertStatus => {
    if (alert.triggeredAt) return "triggered";
    if (price !== null && isAlertConditionMet(alert, price)) return "met";
    return "watching";
};

const AlertsList = async ({ alerts }: { alerts: PriceAlert[] }) => {
    const prices = await getPrices(alerts.map((alert) => alert.symbol));

    return (
        <div className="alert-list">
            {alerts.length === 0 ? (
                <p className="alert-empty">
                    No alerts yet. Use “Add Alert” on a watchlist stock or “Create Price Alert” on a stock page.
                </p>
            ) : (
                <ul className="flex flex-col gap-4">
                    {alerts.map((alert) => {
                        const price = prices.get(alert.symbol) ?? null;
                        const status = STATUS_BADGE[statusOf(alert, price)];
                        return (
                            <li key={alert.id} className="alert-item">
                                <p className="alert-name truncate" title={alert.name}>
                                    {alert.name}
                                </p>
                                <div className="alert-details border-gray-600">
                                    <Link
                                        href={`/stocks/${encodeURIComponent(alert.symbol)}`}
                                        className="min-w-0 hover:text-yellow-500"
                                    >
                                        <p className="alert-company truncate">{alert.company}</p>
                                        <p className="text-sm text-gray-500">{alert.symbol}</p>
                                    </Link>
                                    <p className="alert-price">{formatPrice(price)}</p>
                                </div>
                                <div className="alert-actions">
                                    <div className="space-y-1.5">
                                        <p className="text-sm text-gray-400">
                                            Alert when price is{" "}
                                            <span className="font-semibold text-gray-100">
                                                {alert.condition === "above" ? ">" : "<"} {formatPrice(alert.threshold)}
                                            </span>
                                        </p>
                                        <span className={cn("inline-block rounded px-2 py-0.5 text-xs font-medium", status.className)}>
                                            {status.label}
                                            {alert.triggeredAt && alert.triggeredPrice ? ` at ${formatPrice(alert.triggeredPrice)}` : ""}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <PriceAlertDialog
                                            variant="edit"
                                            symbol={alert.symbol}
                                            company={alert.company}
                                            currentPrice={price}
                                            alert={{
                                                id: alert.id,
                                                name: alert.customName,
                                                condition: alert.condition,
                                                threshold: alert.threshold,
                                            }}
                                        />
                                        <DeleteAlertButton id={alert.id} name={alert.name} />
                                    </div>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
};

export default AlertsList;
