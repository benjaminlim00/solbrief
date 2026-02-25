# Token Safety Indicators

## Overview

Add safety indicators to token discovery surfaces (Trending cards, Tokens to Watch) to help users assess token risk at a glance.

## Visual Design

### Badge

Three states based on Jupiter's signals:
- **Green checkmark** - `isVerified: true` or has "verified" tag
- **Yellow warning** - Not verified but mint AND freeze authority disabled
- **Gray question mark** - Unverified, limited data

### Tooltip

Shows badge meaning + audit details with plain-English explanations:

```
┌───────────────────────────────────────────┐
│ ✓ Verified by Jupiter                     │
├───────────────────────────────────────────┤
│ ✓ Mint authority disabled                 │
│   Can't create more tokens                │
│                                           │
│ ✓ Freeze authority disabled               │
│   Can't freeze your wallet                │
│                                           │
│ ✓ LP 94% burned                           │
│   Liquidity can't be pulled               │
│                                           │
│ ⚠ Top holders: 23%                        │
│   Concentrated ownership                  │
├───────────────────────────────────────────┤
│ Organic score: Medium                     │
└───────────────────────────────────────────┘
```

## Data

### Types

```typescript
interface TokenAudit {
  mintAuthorityDisabled?: boolean;
  freezeAuthorityDisabled?: boolean;
  lpBurnedPercentage?: number;
  topHoldersPercentage?: number;
}

interface TokenSafety {
  isVerified: boolean;
  organicScoreLabel: 'high' | 'medium' | 'low' | null;
  audit: TokenAudit | null;
}
```

### Thresholds

| Check | Good (✓) | Caution (⚠) | Bad (✗) |
|-------|----------|-------------|---------|
| Mint authority | disabled | - | enabled |
| Freeze authority | disabled | - | enabled |
| LP burned | ≥80% | 50-79% | <50% |
| Top holders | <30% | 30-50% | >50% |

Missing data shows "Unknown" in gray.

## Placement

| Location | Badge Position |
|----------|----------------|
| TrendingCard | Top-right corner |
| Tokens to Watch | Next to token symbol |

## Implementation

1. Update `/api/trending` to include audit data from Jupiter
2. Update digest enrichment to include audit data
3. Create `SafetyBadge` component (badge + tooltip)
4. Add to `TrendingCard`
5. Add to `DigestCard` tokens to watch section
