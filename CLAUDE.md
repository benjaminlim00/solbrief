# Solbrief

Solana-focused crypto news dashboard with AI-generated digests.

## Tech Stack

- **Frontend:** Vite + React + TypeScript + Tailwind CSS + Zustand + React Query
- **Backend:** Cloudflare Workers + Hono
- **Auth:** Clerk
- **Database:** PostgreSQL on Neon + Drizzle ORM + Cloudflare Hyperdrive
- **Cache:** Cloudflare KV
- **AI:** Grok API (xAI) with x_search and web_search tools

## Project Structure

```
solbrief/
├── apps/
│   ├── web/          # Vite + React SPA (Cloudflare Pages)
│   └── api/          # Hono API (Cloudflare Workers)
└── packages/
    └── shared/       # Shared types
```

## Commands

```bash
pnpm install                          # Install dependencies
pnpm --filter web dev                 # Frontend dev (port 5173)
pnpm --filter api dev                 # API dev (port 8787)
pnpm --filter api run db:push         # Push schema to DB
pnpm --filter api run db:studio       # Open Drizzle Studio
pnpm --filter api run deploy          # Deploy API
pnpm --filter web run build && pnpm --filter web run deploy  # Deploy web
```

## Environment Variables

### apps/web/.env
```
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
VITE_API_URL=http://localhost:8787
```

### apps/api/.dev.vars
```
CLERK_SECRET_KEY=sk_test_...
GROK_API_KEY=xai-...
DATABASE_URL=postgresql://...
```

## Key Patterns

- Use fetch for Grok API calls (no SDK) - uses `/v1/responses` endpoint with structured outputs
- Drizzle ORM for all database queries
- Clerk middleware on `/api/*` routes
- Base digests stored in KV, keyed by trader type (`digest:{traderType}`)
- Watchlist digests stored in KV, keyed by `watchlist_digest:{userId}:{date}`
- Cron runs every 48 hours to regenerate base digests

## Trader Types

- `meme_trader` - Meme coins, social buzz
- `token_hunter` - New launches, early movers
- `defi_trader` - DeFi tokens, TVL changes
- `whale_watcher` - Large wallet movements
- `airdrop_hunter` - Airdrops, governance tokens

## Subscription Tiers

- **Free:** 5 watchlist digests/month (manual button)
- **Pro ($20/mo):** Daily auto-generated watchlist digest
- **Ultra ($100/mo):** Same as Pro + future features

## External APIs

- Jupiter Trending: `https://datapi.jup.ag/v1/assets/toptrending/24h`
- Jupiter Search: `https://datapi.jup.ag/v1/assets/search`
- Grok API: `https://api.x.ai/v1/responses` (model: grok-4-1-fast-reasoning)

## API Routes

- `GET /` - Health check
- `GET /api/tokens/search?q=` - Search tokens (no auth)
- `GET /api/user` - Get current user
- `POST /api/user` - Create user (on first sign-in)
- `PATCH /api/user` - Update user (trader type)
- `GET /api/watchlist` - Get user's watchlist
- `POST /api/watchlist` - Add token to watchlist
- `DELETE /api/watchlist/:id` - Remove token
- `GET /api/digest` - Get base digest for user's trader type
- `GET /api/digest/watchlist` - Get cached watchlist digest
- `POST /api/digest/watchlist` - Generate watchlist digest

## Future Work

- Stripe subscription billing
- Ultra tier features
- Push notifications
