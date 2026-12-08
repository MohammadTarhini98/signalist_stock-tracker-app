import { NonRetriableError } from "inngest";
import { sendEmail } from "@/lib/email/mailer";
import { welcomeEmail } from "@/lib/email/templates";
import { inngest, userSignedUp } from "@/lib/inngest/client";
import { getEmailRecipient } from "@/lib/users";

export const sendWelcomeEmail = inngest.createFunction(
    {
        id: "send-welcome-email",
        triggers: [userSignedUp],
        // A duplicate event (e.g. a retried send) must not send a second welcome email.
        idempotency: "event.data.userId",
        retries: 4,
    },
    async ({ event, step }) => {
        const user = await step.run("load-user", () => getEmailRecipient(event.data.userId));
        if (!user) throw new NonRetriableError(`User ${event.data.userId} not found`);

        await step.run("send-email", () => sendEmail({ to: user.email, ...welcomeEmail(user) }));
        return { sent: true };
    },
);
