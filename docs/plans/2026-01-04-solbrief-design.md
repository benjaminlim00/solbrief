# Solbrief Design Document

Solana-focused crypto news dashboard with AI-generated digests tailored to trader types.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Cloudflare Pages                        │
│  Vite + React SPA + Tailwind + Zustand + React Query        │
│  Clerk React SDK (auth)                                     │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   Cloudflare Workers                        │
│  Hono API + Clerk middleware                                │
│  ├── /api/user/*       (profile, preferences)               │
│  ├── /api/watchlist/*  (CRUD)                               │
│  ├── /api/digest       (get digests)                        │
│  └── /api/tokens/*     (search Jupiter)                     │
│                                                             │
│  Cron Trigger (every 2 days, will be daily)                 │
│  └── Generates 5 base digests via Grok API                  │
└─────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┼───────────────┐
              ▼               ▼               ▼
        ┌──────────┐   ┌───────────┐   ┌───────────┐
        │  Neon    │   │  Jupiter  │   │   Grok    │
        │ Postgres │   │   APIs    │   │   API     │
        │ (Hyper-  │   │           │   │  (fetch)  │
        │  drive)  │   │           │   │           │
        └──────────┘   └───────────┘   └───────────┘
```

## Trader Types

| Type | Focus |
|------|-------|
| `meme_trader` | Trending meme tokens, social buzz, volume spikes |
| `token_hunter` | Recent launches, new liquidity, early movers |
| `defi_trader` | DeFi tokens, TVL changes, yield opportunities |
| `whale_watcher` | Large wallet movements, smart money flows |
| `airdrop_hunter` | Potential airdrops, governance tokens |

## Subscription Tiers

| Tier | Price | Base Digest | Watchlist Digest |
|------|-------|-------------|------------------|
| Free | $0 | Always available | 5/month, manual button |
| Pro | $20/month | Always available | 1/day, auto-generated |
| Ultra | $100/month | Always available | 1/day + future features |

## Database Schema (PostgreSQL on Neon)

```sql
users
├── id                      TEXT PRIMARY KEY (Clerk user ID)
├── email                   TEXT
├── trader_type             TEXT
├── subscription_tier       TEXT DEFAULT 'free'
├── stripe_customer_id      TEXT                 -- future
├── stripe_subscription_id  TEXT                 -- future
├── subscription_status     TEXT DEFAULT 'none'  -- future
├── subscription_expires_at TIMESTAMP            -- future
├── watchlist_usage         INTEGER DEFAULT 0
├── usage_reset_at          TIMESTAMP
├── created_at              TIMESTAMP
└── updated_at              TIMESTAMP

watchlist
├── id              UUID PRIMARY KEY
├── user_id         TEXT REFERENCES users(id)
├── token_address   TEXT
├── token_symbol    TEXT
├── token_name      TEXT
├── added_at        TIMESTAMP
└── UNIQUE(user_id, token_address)
```

## KV Storage (Cloudflare KV)

```
digest:meme_trader              → { content, generated_at }
digest:token_hunter             → { content, generated_at }
digest:defi_trader              → { content, generated_at }
digest:whale_watcher            → { content, generated_at }
digest:airdrop_hunter           → { content, generated_at }

watchlist_digest:{user_id}:{date} → { content, generated_at }
```

## API Routes

```
POST   /api/user                  Create/sync user on first login
GET    /api/user                  Get current user profile
PATCH  /api/user                  Update trader_type

GET    /api/watchlist             Get user's watchlist
POST   /api/watchlist             Add token to watchlist
DELETE /api/watchlist/:address    Remove token

GET    /api/digest                Get base digest for user's trader_type
POST   /api/digest/watchlist      Generate watchlist digest (checks usage limits)
GET    /api/digest/watchlist      Get cached watchlist digest for today

GET    /api/tokens/search?q=      Search Jupiter token list
```

## UI Layout (Single-Column Feed)

```
┌─────────────────────────────────────────────────────┐
│  Logo                    [Meme Trader ▼]  [Avatar] │
├─────────────────────────────────────────────────────┤
│  ┌───────────────────────────────────────────────┐  │
│  │ QUICK PULSE                                   │  │
│  │ SOL $185.42 ↑2.3%  •  Watchlist avg: +5.2%   │  │
│  └───────────────────────────────────────────────┘  │
│                                                     │
│  ┌───────────────────────────────────────────────┐  │
│  │ YOUR WATCHLIST INSIGHTS                       │  │
│  │ • BONK showing unusual volume spike...        │  │
│  │ • JUP approaching key resistance...           │  │
│  │ [Generate New]         2/5 free remaining     │  │
│  └───────────────────────────────────────────────┘  │
│                                                     │
│  ┌───────────────────────────────────────────────┐  │
│  │ MARKET PULSE • Meme Trader Edition            │  │
│  │ • Meme sector rallied 12% as SOL breaks $180  │  │
│  │ • Top movers: BONK, WIF, POPCAT               │  │
│  └───────────────────────────────────────────────┘  │
│                                                     │
│  ┌───────────────────────────────────────────────┐  │
│  │ TOKENS TO WATCH                               │  │
│  │ POPCAT  $1.82  ↑8%   [+ Add]                  │  │
│  │ "Breaking out of consolidation"               │  │
│  └───────────────────────────────────────────────┘  │
│                                                     │
│  ┌───────────────────────────────────────────────┐  │
│  │ YOUR WATCHLIST                       [+ Add]  │  │
│  │ SOL      $185.42   +2.3%                      │  │
│  │ BONK     $0.00003  +15.2%                     │  │
│  └───────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

## Pages

- `/` - Landing (redirect to /dashboard if logged in)
- `/sign-in` - Clerk sign-in
- `/sign-up` - Clerk sign-up
- `/onboarding` - Trader type selection (first-time users)
- `/dashboard` - Main dashboard
- `/settings` - Change trader type, subscription info (slide-over panel)

## External APIs

**Jupiter Price API v2:**
```
GET https://api.jup.ag/price/v2?ids={mint1},{mint2}
```

**Jupiter Token List:**
```
GET https://token.jup.ag/all
```

**Grok API (via fetch):**
Used to generate digests with trader-type-specific prompts.

## Future Work

- Stripe Checkout + Webhooks for subscription billing
- Ultra tier exclusive features (TBD)
- Push notifications
- Change cron from 2 days to daily
