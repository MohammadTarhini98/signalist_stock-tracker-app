import { Inngest, eventType } from "inngest";
import { z } from "zod";

/**
 * Inngest client and typed events.
 *
 * Local: INNGEST_DEV=1 points the SDK at the Dev Server from docker compose.
 * Production: INNGEST_EVENT_KEY / INNGEST_SIGNING_KEY authenticate events
 * and verify that requests to /api/inngest really come from Inngest.
 *
 * Event payloads carry ids only, never emails or names: personal data is
 * read from the database inside the function, so it isn't stored in Inngest's event history.
 */
export const inngest = new Inngest({ id: "signalist" });

/** Sent after a successful sign-up. */
export const userSignedUp = eventType("app/user.signed-up", {
    schema: z.object({ userId: z.string().min(1) }),
});

/** Fanned out by the daily scheduler, one per user, so each digest is retried independently. */
export const newsSummaryRequested = eventType("app/news-summary.requested", {
    schema: z.object({ userId: z.string().min(1), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }),
});
