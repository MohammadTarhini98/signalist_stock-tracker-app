import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

/**
 * SMTP transport, configured from env:
 *   SMTP_HOST, SMTP_PORT, SMTP_SECURE ("true" for implicit TLS on 465),
 *   SMTP_USER / SMTP_PASS (optional, e.g. not needed for local Mailpit), EMAIL_FROM.
 * On port 587 nodemailer upgrades to TLS with STARTTLS automatically.
 */

export type EmailMessage = {
    to: string;
    subject: string;
    html: string;
    text: string;
};

let transporter: Transporter | null = null;

const getTransporter = (): Transporter => {
    if (transporter) return transporter;

    const host = process.env.SMTP_HOST;
    if (!host) throw new Error("SMTP_HOST is not set");

    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    transporter = nodemailer.createTransport({
        host,
        port: Number(process.env.SMTP_PORT ?? 587),
        secure: process.env.SMTP_SECURE === "true",
        auth: user && pass ? { user, pass } : undefined,
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 20_000,
    });
    return transporter;
};

export async function sendEmail(message: EmailMessage): Promise<void> {
    const from = process.env.EMAIL_FROM;
    if (!from) throw new Error("EMAIL_FROM is not set");
    await getTransporter().sendMail({ from, ...message });
}
