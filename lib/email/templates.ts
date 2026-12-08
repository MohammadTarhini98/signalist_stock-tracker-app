import "server-only";
import type { EmailMessage } from "@/lib/email/mailer";
import { formatPrice } from "@/lib/format";
import type { EmailRecipient } from "@/lib/users";

/**
 * Email templates. Every interpolated value goes through escapeHtml, and
 * links from third parties (news) must be http(s), because names, alert
 * names and headlines are user- or vendor-controlled text.
 */

type Message = Omit<EmailMessage, "to">;

const escapeHtml = (value: string) =>
    value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");

const safeUrl = (value: string): string | null => {
    try {
        const url = new URL(value);
        return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
    } catch {
        return null;
    }
};

export const appUrl = (path = "/") => new URL(path, process.env.BETTER_AUTH_URL ?? "http://localhost:3000").toString();

const firstName = (name: string) => name.trim().split(/\s+/)[0] || "there";

const button = (href: string, label: string) =>
    `<a href="${escapeHtml(href)}" style="display:inline-block;background:#FDD458;color:#111;font-weight:600;text-decoration:none;padding:12px 20px;border-radius:6px">${escapeHtml(label)}</a>`;

/** Table-based layout with inline styles: what email clients render reliably. */
const layout = (title: string, body: string) => `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background:#050505;font-family:Arial,Helvetica,sans-serif;color:#CCDADC">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#050505;padding:24px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#141414;border:1px solid #30333A;border-radius:8px">
<tr><td style="padding:24px 28px;border-bottom:1px solid #30333A;font-size:20px;font-weight:700;color:#FDD458">Signalist</td></tr>
<tr><td style="padding:28px;font-size:15px;line-height:1.6">${body}</td></tr>
<tr><td style="padding:16px 28px;border-top:1px solid #30333A;font-size:12px;color:#7A7F87">
You're receiving this because you have a Signalist account. Market data is for information only and is not investment advice.
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

export function welcomeEmail(user: EmailRecipient): Message {
    const profile = [
        user.investmentGoals && `<li><strong>Goal:</strong> ${escapeHtml(user.investmentGoals)}</li>`,
        user.riskTolerance && `<li><strong>Risk tolerance:</strong> ${escapeHtml(user.riskTolerance)}</li>`,
        user.preferredIndustry && `<li><strong>Favorite industry:</strong> ${escapeHtml(user.preferredIndustry)}</li>`,
    ].filter(Boolean);

    const industryTip = user.preferredIndustry
        ? `Start by searching for a few ${escapeHtml(user.preferredIndustry)} companies and adding them to your watchlist.`
        : "Start by searching for a few companies you follow and adding them to your watchlist.";

    return {
        subject: "Welcome to Signalist",
        text: [
            `Hi ${firstName(user.name)},`,
            "",
            "Welcome to Signalist. Build a watchlist, set price alerts, and get a daily news summary for the stocks you follow.",
            "",
            `Open Signalist: ${appUrl("/")}`,
        ].join("\n"),
        html: layout(
            "Welcome to Signalist",
            `<p style="margin:0 0 16px;font-size:18px;color:#fff">Hi ${escapeHtml(firstName(user.name))}, welcome to Signalist.</p>
<p style="margin:0 0 16px">Here's what we have on file for you, so your alerts and news summary fit how you invest:</p>
${profile.length ? `<ul style="margin:0 0 16px;padding-left:20px">${profile.join("")}</ul>` : ""}
<p style="margin:0 0 16px">${industryTip} Then set a price alert on any stock, and we'll email you when it crosses your target.</p>
<p style="margin:24px 0 0">${button(appUrl("/"), "Open Signalist")}</p>`,
        ),
    };
}

export type TriggeredAlert = {
    name: string;
    symbol: string;
    company: string;
    condition: "above" | "below";
    threshold: number;
    price: number;
};

export function priceAlertEmail(user: EmailRecipient, alert: TriggeredAlert): Message {
    const direction = alert.condition === "above" ? "rose above" : "fell below";
    const summary = `${alert.symbol} ${direction} ${formatPrice(alert.threshold)}. It's now ${formatPrice(alert.price)}.`;
    const stockUrl = appUrl(`/stocks/${encodeURIComponent(alert.symbol)}`);

    return {
        subject: `Price alert: ${alert.symbol} ${direction} ${formatPrice(alert.threshold)}`,
        text: [
            `Hi ${firstName(user.name)},`,
            "",
            `Your alert "${alert.name}" was triggered.`,
            `${alert.company} (${alert.symbol}): ${summary}`,
            "",
            "This alert is now paused. Edit it on your watchlist page to turn it back on.",
            "",
            `View ${alert.symbol}: ${stockUrl}`,
        ].join("\n"),
        html: layout(
            `Price alert: ${alert.symbol}`,
            `<p style="margin:0 0 8px;font-size:13px;color:#7A7F87;text-transform:uppercase;letter-spacing:.05em">Price alert triggered</p>
<p style="margin:0 0 16px;font-size:20px;font-weight:700;color:#FDD458">${escapeHtml(alert.name)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#212328;border:1px solid #30333A;border-radius:6px;margin:0 0 16px">
<tr><td style="padding:16px">
<div style="color:#fff;font-weight:600">${escapeHtml(alert.company)} (${escapeHtml(alert.symbol)})</div>
<div style="margin-top:6px">${escapeHtml(summary)}</div>
</td></tr>
</table>
<p style="margin:0 0 16px">This alert is now paused so you don't get repeat emails. Edit it on your watchlist page to turn it back on.</p>
<p style="margin:24px 0 0">${button(stockUrl, `View ${alert.symbol}`)}</p>`,
        ),
    };
}

export type NewsArticle = {
    headline: string;
    summary: string;
    source: string;
    url: string;
    datetime: number;
};

export type NewsSection = { title: string; articles: NewsArticle[] };

export function newsSummaryEmail(user: EmailRecipient, date: string, sections: NewsSection[], fromWatchlist: boolean): Message {
    const intro = fromWatchlist
        ? "Here are the latest headlines for the stocks on your watchlist."
        : "Your watchlist is empty, so here are today's top market headlines. Add stocks to your watchlist to get news about them.";

    const articleHtml = (article: NewsArticle) => {
        const url = safeUrl(article.url);
        const headline = escapeHtml(article.headline);
        const summary = article.summary.length > 240 ? `${article.summary.slice(0, 237).trimEnd()}…` : article.summary;
        return `<tr><td style="padding:12px 0;border-top:1px solid #30333A">
<div style="font-weight:600;color:#fff">${url ? `<a href="${escapeHtml(url)}" style="color:#fff;text-decoration:none">${headline}</a>` : headline}</div>
${summary ? `<div style="margin-top:4px;font-size:14px">${escapeHtml(summary)}</div>` : ""}
<div style="margin-top:4px;font-size:12px;color:#7A7F87">${escapeHtml(article.source)}</div>
</td></tr>`;
    };

    const sectionHtml = sections
        .map(
            (section) => `<p style="margin:24px 0 4px;font-size:16px;font-weight:700;color:#FDD458">${escapeHtml(section.title)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${section.articles.map(articleHtml).join("")}</table>`,
        )
        .join("");

    const text = [
        `Hi ${firstName(user.name)},`,
        "",
        intro,
        ...sections.flatMap((section) => [
            "",
            section.title,
            ...section.articles.map((article) => `- ${article.headline} (${article.source})${safeUrl(article.url) ? `\n  ${safeUrl(article.url)}` : ""}`),
        ]),
        "",
        `Open Signalist: ${appUrl("/")}`,
    ].join("\n");

    return {
        subject: `Your market news summary for ${date}`,
        text,
        html: layout(
            `Market news summary ${date}`,
            `<p style="margin:0 0 8px;font-size:18px;color:#fff">Hi ${escapeHtml(firstName(user.name))},</p>
<p style="margin:0">${escapeHtml(intro)}</p>
${sectionHtml}
<p style="margin:28px 0 0">${button(appUrl("/watchlist"), "Open your watchlist")}</p>`,
        ),
    };
}
