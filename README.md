# Quantova Market

## Deploy to Netlify

This is a Next.js App Router application with API routes. Netlify's Next.js adapter is configured in `netlify.toml`; do not set `output: "export"` or publish a static `out` directory.

1. Import the repository into Netlify.
2. Keep the build command as `npm run build` and Node.js as version 24. The included `netlify.toml` sets both.
3. Deploy. The Netlify Next.js adapter handles pages, route handlers, and server-rendered output.

Market data is fetched from CoinGecko and Frankfurter/ECB by the API routes. Provider availability and rate limits may vary.

## Data persistence warning

The current account, session, support-chat, and transaction store uses SQLite at `data/aster.db`. Netlify Functions have ephemeral filesystems and can run as multiple isolated instances, so this local database is suitable only for previews or disposable tests. Before accepting real users or data, replace the SQLite implementation in `src/lib/db.ts` with a managed, persistent database and configure its secret connection string in Netlify environment variables. Do not store production credentials or personal data in a function-local database.

Payment processing, custody, KYC, email delivery, and trade execution are not connected. Requests recorded by this app are not completed financial transactions.
