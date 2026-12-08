# Signalist

Real-time stock tracking: market dashboard, stock search, watchlists, price alerts by email, and a daily news summary.

Built with Next.js 16 (Cache Components), Better Auth, MongoDB, Inngest and Finnhub.

## Prerequisites

### Software

| Tool | Version | Why |
|---|---|---|
| [Node.js](https://nodejs.org) | 20.19 or newer, **22 LTS recommended** | The MongoDB driver requires ≥ 20.19, Next.js ≥ 20.9 |
| [pnpm](https://pnpm.io) | 11.x | Package manager (`pnpm-lock.yaml`, `pnpm-workspace.yaml`). Enable with `corepack enable` |
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) with Compose v2 | Recent | Runs MongoDB, the Inngest Dev Server and Mailpit locally |
| [Git](https://git-scm.com) | Recent | Source control |

### Accounts and keys

| Service | Used for | Cost |
|---|---|---|
| [Finnhub](https://finnhub.io/register) API key | Search, quotes, company profiles, P/E, news, alert checks | Free tier, 60 requests/minute |

TradingView chart widgets need no key.

### Free local ports

| Port | Service |
|---|---|
| 3000 | Next.js app (the Inngest Dev Server calls it on this port) |
| 27017 | MongoDB |
| 8288 | Inngest Dev Server dashboard |
| 1027 / 8027 | Mailpit SMTP / web inbox |

All Docker ports are bound to `127.0.0.1`, so the local services aren't reachable from your network.

## Getting started

1. **Install dependencies**

   ```bash
   corepack enable
   pnpm install
   ```

2. **Create your environment file**

   Copy `.env.example` to `.env.local` and fill it in. `.env.local` is git-ignored: never commit it.

   | Variable | Local value |
   |---|---|
   | `MONGODB_URI` | `mongodb://localhost:27017/signalist?directConnection=true` |
   | `MONGODB_TRANSACTIONS` | `true` |
   | `BETTER_AUTH_SECRET` | 32+ random bytes, e.g. `openssl rand -base64 32` |
   | `BETTER_AUTH_URL` | `http://localhost:3000` |
   | `FINNHUB_API_KEY` | Your Finnhub key |
   | `INNGEST_DEV` | `1` |
   | `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` | `localhost` / `1027` / `false` |
   | `EMAIL_FROM` | `"Signalist <no-reply@signalist.local>"` |

3. **Start the local services** (MongoDB, Inngest Dev Server, Mailpit)

   ```bash
   docker compose up -d
   ```

4. **Run the app**

   ```bash
   pnpm dev
   ```

| URL | What |
|---|---|
| http://localhost:3000 | The app |
| http://localhost:8288 | Inngest dashboard: function runs; trigger scheduled jobs manually with **Invoke** |
| http://localhost:8027 | Mailpit: every email the app sends locally lands here instead of being delivered |

To stop the services: `docker compose down` (data is kept in the `mongo-data` volume).

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Development server on port 3000 |
| `pnpm build` | Production build |
| `pnpm start` | Serve the production build |
| `pnpm lint` | ESLint |

## Background jobs

Defined in `lib/inngest/functions` and served at `/api/inngest`.

| Job | Schedule | What it does |
|---|---|---|
| Welcome email | After sign-up | Sends a welcome email based on the user's investing preferences |
| Price-alert checker | Every 5 minutes, 09:00–16:59 New York time, Mon–Fri | Checks armed alerts, marks the ones whose condition is met, and emails their owners |
| Daily news summary | Weekdays 08:00 New York time | Emails each user headlines for their watchlist (or market headlines if it's empty) |

## Production prerequisites

| Need | Options / notes |
|---|---|
| Hosting for Next.js | Vercel, or any Node 22 host or container |
| MongoDB | Managed (e.g. MongoDB Atlas) or self-hosted. Must be a **replica set** (Better Auth uses transactions), with authentication and TLS |
| Inngest | Inngest Cloud or self-hosted Inngest. Set `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY`, and remove `INNGEST_DEV` |
| Email (SMTP) | Amazon SES, Postmark, Resend, Mailgun, etc. Verify the sending domain with SPF, DKIM and DMARC |
| Domain and HTTPS | Set `BETTER_AUTH_URL` to the public `https://` URL |
| Secrets | Store them in your host's secret manager rather than in env files |

### Before inviting real users

- Add email verification and an unsubscribe option for the daily news summary (not built yet).
- Consider a paid Finnhub plan if many users set alerts: the free tier limits how many symbols can be checked every 5 minutes.
- The planned AI insights feature will need an LLM provider (cloud API or local model).

## Notes

- `partialPrefetching` is off in `next.config.ts`: with Next.js 16.4.6 it makes dev-time instant-navigation validation report the route-group layouts as dropped. Re-test when upgrading Next.js.
- pnpm blocks dependency install scripts unless they're listed in `pnpm-workspace.yaml`; `protobufjs` is deliberately denied.
