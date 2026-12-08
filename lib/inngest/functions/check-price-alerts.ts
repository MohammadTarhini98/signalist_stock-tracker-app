import { cron } from "inngest";
import { getArmedAlertsForSymbols, getArmedAlertSymbols, isAlertConditionMet, markAlertTriggered } from "@/lib/alerts";
import { sendEmail } from "@/lib/email/mailer";
import { priceAlertEmail, type TriggeredAlert } from "@/lib/email/templates";
import { getQuote, isFinnhubConfigured } from "@/lib/finnhub";
import { inngest } from "@/lib/inngest/client";
import { getEmailRecipient } from "@/lib/users";

/**
 * Every 5 minutes during US market hours: fetch one quote per symbol that has
 * an armed alert, trigger the alerts whose condition is met, and email their owners.
 *
 * Symbols are checked in batches with a pause between them so the job stays
 * under Finnhub's free-tier limit (60 requests/minute) alongside normal page traffic.
 */

const SYMBOLS_PER_BATCH = 25;
const PAUSE_BETWEEN_BATCHES = "30s";

const chunk = <T,>(items: T[], size: number): T[][] =>
    Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, (index + 1) * size));

/** Latest price per symbol; symbols whose lookup fails are left out and retried next run. */
async function fetchPrices(symbols: string[]): Promise<Record<string, number>> {
    const quotes = await Promise.all(
        symbols.map(async (symbol) => {
            try {
                const quote = await getQuote(symbol);
                return quote && Number.isFinite(quote.price) && quote.price > 0 ? ([symbol, quote.price] as const) : null;
            } catch (error) {
                console.error(`Alert check: quote for ${symbol} failed`, error);
                return null;
            }
        }),
    );
    return Object.fromEntries(quotes.filter((entry) => entry !== null));
}

type FiredAlert = TriggeredAlert & { id: string; userId: string };

export const checkPriceAlerts = inngest.createFunction(
    {
        id: "check-price-alerts",
        // US market hours, New York time (handles daylight saving automatically).
        triggers: [cron("TZ=America/New_York */5 9-16 * * 1-5")],
        // A slow run must never overlap the next one.
        singleton: { mode: "skip" },
        retries: 3,
    },
    async ({ step }) => {
        if (!isFinnhubConfigured()) return { skipped: "FINNHUB_API_KEY is not set" };

        const symbols = await step.run("load-armed-symbols", () => getArmedAlertSymbols());
        const batches = chunk(symbols, SYMBOLS_PER_BATCH);
        let fired = 0;

        for (const [index, batch] of batches.entries()) {
            if (index > 0) await step.sleep(`pause-${index}`, PAUSE_BETWEEN_BATCHES);

            const prices = await step.run(`fetch-quotes-${index}`, () => fetchPrices(batch));

            // Marking happens in its own step, so a retry of a later email step can't trigger an alert twice.
            const triggered = await step.run(`trigger-alerts-${index}`, async (): Promise<FiredAlert[]> => {
                const alerts = await getArmedAlertsForSymbols(batch);
                const results: FiredAlert[] = [];
                for (const alert of alerts) {
                    const price = prices[alert.symbol];
                    if (price === undefined || !isAlertConditionMet(alert, price)) continue;
                    if (await markAlertTriggered(alert, price)) {
                        results.push({ ...alert, price });
                    }
                }
                return results;
            });

            for (const alert of triggered) {
                // One step per email: a failed send is retried on its own without re-sending the others.
                await step.run(`notify-${alert.id}`, async () => {
                    const user = await getEmailRecipient(alert.userId);
                    if (!user) return { sent: false, reason: "user not found" };
                    await sendEmail({ to: user.email, ...priceAlertEmail(user, alert) });
                    return { sent: true };
                });
            }
            fired += triggered.length;
        }

        return { symbolsChecked: symbols.length, alertsTriggered: fired };
    },
);
