import { serve } from "inngest/next";
import { inngest } from "@/lib/inngest/client";
import { functions } from "@/lib/inngest/functions";

/**
 * Inngest calls this endpoint to run functions. In production the SDK
 * verifies every request with INNGEST_SIGNING_KEY, so it can't be invoked by anyone else.
 * Excluded from the auth proxy (see proxy.ts) because Inngest has no user session.
 */
export const { GET, POST, PUT } = serve({ client: inngest, functions });
