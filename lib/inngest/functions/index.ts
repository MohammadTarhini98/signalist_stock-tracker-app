import { checkPriceAlerts } from "@/lib/inngest/functions/check-price-alerts";
import { scheduleDailyNewsSummaries, sendDailyNewsSummary } from "@/lib/inngest/functions/daily-news-summary";
import { sendWelcomeEmail } from "@/lib/inngest/functions/welcome-email";

/** Every function served at /api/inngest. */
export const functions = [sendWelcomeEmail, checkPriceAlerts, scheduleDailyNewsSummaries, sendDailyNewsSummary];
