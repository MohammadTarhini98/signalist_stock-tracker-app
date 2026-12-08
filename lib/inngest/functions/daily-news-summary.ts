import { cron, NonRetriableError } from "inngest";
import { sendEmail } from "@/lib/email/mailer";
import { newsSummaryEmail, type NewsSection } from "@/lib/email/templates";
import { getCompanyNews, getMarketNews, isFinnhubConfigured } from "@/lib/finnhub";
import { inngest, newsSummaryRequested } from "@/lib/inngest/client";
import { getEmailRecipient, listUserIds } from "@/lib/users";
import { getWatchlist } from "@/lib/watchlist";

/**
 * Daily news summary, in two functions:
 *  1. A weekday-morning scheduler that fans out one event per user.
 *  2. A per-user function that builds and sends that user's email. Each user
 *     is retried on their own, and throttling keeps Finnhub usage within the free tier.
 */

const TIME_ZONE = "America/New_York";
const USERS_PER_PAGE = 200;
const SYMBOLS_PER_SUMMARY = 5;
const ARTICLES_PER_SYMBOL = 3;
const NEWS_LOOKBACK_DAYS = 2;

/** YYYY-MM-DD in New York time. */
const marketDate = (date: Date) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);

const daysBefore = (isoDate: string, days: number) => {
    const date = new Date(`${isoDate}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() - days);
    return date.toISOString().slice(0, 10);
};

export const scheduleDailyNewsSummaries = inngest.createFunction(
    {
        id: "schedule-daily-news-summaries",
        // Weekdays at 08:00 New York time, before the US market opens.
        triggers: [cron(`TZ=${TIME_ZONE} 0 8 * * 1-5`)],
        singleton: { mode: "skip" },
    },
    async ({ step }) => {
        const date = await step.run("market-date", () => marketDate(new Date()));

        let afterId: string | null = null;
        let queued = 0;
        for (let page = 0; ; page++) {
            const cursor = afterId;
            const userIds: string[] = await step.run(`load-users-${page}`, () => listUserIds(cursor, USERS_PER_PAGE));
            if (userIds.length === 0) break;

            await step.sendEvent(
                `queue-summaries-${page}`,
                userIds.map((userId) => newsSummaryRequested.create({ userId, date })),
            );
            queued += userIds.length;
            if (userIds.length < USERS_PER_PAGE) break;
            afterId = userIds[userIds.length - 1];
        }
        return { date, queued };
    },
);

export const sendDailyNewsSummary = inngest.createFunction(
    {
        id: "send-daily-news-summary",
        triggers: [newsSummaryRequested],
        // At most one summary per user per day, even if the scheduler is re-run.
        idempotency: "event.data.userId + '-' + event.data.date",
        // Up to 6 Finnhub calls per user (many served from cache): stay well under 60/minute.
        throttle: { limit: 8, period: "1m" },
        concurrency: 5,
        retries: 3,
    },
    async ({ event, step }) => {
        if (!isFinnhubConfigured()) throw new NonRetriableError("FINNHUB_API_KEY is not set");
        const { userId, date } = event.data;

        const user = await step.run("load-user", () => getEmailRecipient(userId));
        if (!user) return { sent: false, reason: "user not found" };

        const { sections, fromWatchlist } = await step.run("collect-news", async () => {
            const watchlist = (await getWatchlist(userId)).slice(0, SYMBOLS_PER_SUMMARY);
            const from = daysBefore(date, NEWS_LOOKBACK_DAYS);

            const companySections: NewsSection[] = [];
            for (const entry of watchlist) {
                const articles = await getCompanyNews(entry.symbol, from, date, ARTICLES_PER_SYMBOL).catch((error) => {
                    console.error(`News summary: news for ${entry.symbol} failed`, error);
                    return [];
                });
                if (articles.length > 0) {
                    companySections.push({ title: `${entry.company} (${entry.symbol})`, articles });
                }
            }
            if (companySections.length > 0) return { sections: companySections, fromWatchlist: true };

            const market = await getMarketNews();
            return { sections: market.length > 0 ? [{ title: "Market headlines", articles: market }] : [], fromWatchlist: false };
        });

        if (sections.length === 0) return { sent: false, reason: "no news" };

        await step.run("send-email", () =>
            sendEmail({ to: user.email, ...newsSummaryEmail(user, date, sections, fromWatchlist) }),
        );
        return { sent: true, sections: sections.length };
    },
);
