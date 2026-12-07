import { z } from "zod";

/**
 * US ticker symbols: AAPL, BRK.B, BF-B, etc. Up to 10 characters, uppercase.
 * Used by the stock page and every server action that takes a symbol, so a
 * symbol is validated the same way everywhere before it reaches the DB or an API.
 */
export const SYMBOL_PATTERN = /^[A-Z0-9][A-Z0-9.\-]{0,9}$/;

export const normalizeSymbol = (raw: string) => raw.trim().toUpperCase();

export const symbolSchema = z
    .string()
    .transform(normalizeSymbol)
    .refine((symbol) => SYMBOL_PATTERN.test(symbol), "Invalid stock symbol");
