/** Display formatters for market data. All return "—" for missing values. */

const EMPTY = "—";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatPrice = (value: number | null | undefined) =>
    typeof value === "number" && Number.isFinite(value) ? usd.format(value) : EMPTY;

export const formatChangePercent = (value: number | null | undefined) =>
    typeof value === "number" && Number.isFinite(value) ? `${value > 0 ? "+" : ""}${value.toFixed(2)}%` : EMPTY;

/** 2_950_000_000_000 -> "$2.95T" */
export const formatMarketCap = (value: number | null | undefined) => {
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return EMPTY;
    const units: [number, string][] = [[1e12, "T"], [1e9, "B"], [1e6, "M"]];
    for (const [size, suffix] of units) {
        if (value >= size) return `$${(value / size).toFixed(2)}${suffix}`;
    }
    return usd.format(value);
};

export const formatRatio = (value: number | null | undefined) =>
    typeof value === "number" && Number.isFinite(value) ? value.toFixed(1) : EMPTY;

/** Tailwind text color for a price change. */
export const changeColor = (value: number | null | undefined) =>
    typeof value !== "number" || value === 0 ? "text-gray-400" : value > 0 ? "text-green-500" : "text-red-500";
