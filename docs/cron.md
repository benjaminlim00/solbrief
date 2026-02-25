# Cron Jobs & Cache TTLs

## Scheduled Jobs

| Job | Schedule | Description |
|-----|----------|-------------|
| `generateAllDigests` | Every 48 hours | Generates AI digests for all trader types, saves to KV + DB |

### Manual Trigger

```bash
curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://api.solbrief.com/cron/generate-digests
```

## Cache TTLs

| Cache Key | TTL | Description |
|-----------|-----|-------------|
| `trending:24h` | 1 hour | Jupiter trending tokens data |
| `trending:buzz` | 6 hours | Social buzz from Grok x_search (~4 API calls/day) |
| `digest:{traderType}` | Until next cron | Base digest for each trader type |
| `watchlist_digest:{userId}:{traderType}:{date}` | 24 hours | User's watchlist digest |

## Data Flow

```
Trending tokens:
  Jupiter API → KV cache (1hr) → API response
                    ↓
  Grok x_search → buzz cache (6hr) → merged into response

Digests:
  Cron (48hr) → Grok API → KV cache + DB → API response
```

## Grok API Usage

| Feature | Frequency | Calls/Day |
|---------|-----------|-----------|
| Social buzz | Every 6 hours | ~4 |
| Base digests | Every 48 hours | ~2.5 (5 trader types) |
| Watchlist digests | On-demand | Varies by users |

## Currently Disabled

The following features are disabled to reduce API costs:

### 1. Scheduled Digest Generation

- **Status:** Disabled
- **Location:** `wrangler.toml` - `[triggers]` section is commented out
- **To re-enable:** Uncomment the `[triggers]` and `crons` lines in `wrangler.toml`

### 2. Social Buzz (Grok x_search)

- **Status:** Disabled
- **Location:** `src/routes/trending.ts` - buzz fetching logic is commented out
- **To re-enable:** Uncomment the imports and buzz-related code blocks marked with "Social buzz disabled"

## Rate Limiting

Rate limiting is implemented using Cloudflare KV with sliding window counters.

| Endpoint Type | Limit | Window | Identifier |
|---------------|-------|--------|------------|
| Public (`/api/tokens`, `/api/trending`) | 100 requests | 1 minute | IP address |
| Authenticated (`/api/*`) | 60 requests | 1 minute | User ID |
| Digest generation (`POST /api/digest/watchlist`) | 5 requests | 10 minutes | User ID |

### Response Headers

Rate-limited responses include:
- `X-RateLimit-Limit` - Max requests allowed in window
- `X-RateLimit-Remaining` - Requests remaining
- `X-RateLimit-Reset` - Unix timestamp when window resets
- `Retry-After` - Seconds until next request allowed (only on 429)

### Implementation

- **Location:** `src/middleware/rate-limit.ts`
- **Storage:** Cloudflare KV with auto-expiring keys
- **Key format:** `ratelimit:{type}:{identifier}:{window_start}`
