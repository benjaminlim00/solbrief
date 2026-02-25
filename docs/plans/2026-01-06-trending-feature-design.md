# Trending/Hot Now Feature Design

## Overview

Add a "Trending Now" section showing real-time hot tokens, replacing the current watchlist section. The watchlist becomes a compact component within the Watchlist Digest section.

## Layout

```
┌─────────────────────────────────────────────────────┐
│  Trending Now                       Last updated 2m │
│  [Grid of 6-8 trending token cards]                 │
└─────────────────────────────────────────────────────┘
┌────────────────────────┬────────────────────────────┐
│    Today's Digest      │    Watchlist Digest        │
│                        │    [BONK] [WIF] [+ Add]    │
│                        │    AI digest content...    │
└────────────────────────┴────────────────────────────┘
```

## Trending Token Card

Each card displays:
- Token logo (fallback to 2-letter avatar)
- Symbol
- Current price (smart decimal formatting)
- 24h % change (green/red)
- 24h volume (compact: $12.3M, $892K)

Click action: Opens Jupiter swap page for that token.

## Compact Watchlist

Moves into Watchlist Digest header as token chips:
- Small logo + symbol per chip
- Click chip to remove (X on hover)
- "+ Add" button opens search modal
- Max 5-6 visible, "+N more" overflow

## Data Flow

### API
- `GET /api/trending` - New endpoint
- Fetches Jupiter trending API: `https://datapi.jup.ag/v1/assets/toptrending/24h`
- Caches in KV for 5 minutes

### Frontend
- New: `TrendingSection` component (grid container)
- New: `TrendingCard` component (individual card)
- New: `AddTokenModal` component (search modal)
- Modify: Watchlist Digest header to include token chips
- Remove: Current watchlist section from dashboard top

### Refresh Strategy
- React Query with 5-min stale time
- Refetch on window focus
- No websockets for MVP

## No AI Context (Cost Decision)

Trending shows data only (price, volume, change). No AI-generated summaries per token.

**Future enhancement:** Jupiter Content API could provide "why trending" context without AI cost. Add comment in code for this.

## Database

No changes. Trending is external API data. Watchlist already exists.

## Components to Build

1. `TrendingSection` - Grid layout, fetches trending data
2. `TrendingCard` - Individual token display
3. `AddTokenModal` - Token search for watchlist
4. Refactor Dashboard layout
5. New API route `/api/trending`
