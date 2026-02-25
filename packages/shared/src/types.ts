// Trader types
export const TRADER_TYPES = [
  'meme_trader',
  'token_hunter',
  'defi_trader',
  'whale_watcher',
  'airdrop_hunter',
] as const;

export type TraderType = (typeof TRADER_TYPES)[number];

export const TRADER_TYPE_LABELS: Record<TraderType, string> = {
  meme_trader: 'Meme Coin Trader',
  token_hunter: 'New Token Hunter',
  defi_trader: 'DeFi Trader',
  whale_watcher: 'Whale Watcher',
  airdrop_hunter: 'Airdrop Hunter',
};

// Subscription tiers
export const SUBSCRIPTION_TIERS = ['free', 'pro', 'ultra'] as const;
export type SubscriptionTier = (typeof SUBSCRIPTION_TIERS)[number];

// User
export interface User {
  id: string;
  email: string;
  traderType: TraderType;
  subscriptionTier: SubscriptionTier;
  watchlistUsage: number;
  usageResetAt: string;
  createdAt: string;
  updatedAt: string;
  isAdmin: boolean;
}

// Watchlist
export interface WatchlistToken {
  id: string;
  userId: string;
  tokenAddress: string;
  tokenSymbol: string;
  tokenName: string;
  addedAt: string;
  price: number | null;
  priceChange24h: number | null;
  logoUri: string | null;
}

// Digest
export type InsightType = 'opportunity' | 'risk' | 'neutral';

export interface Insight {
  observation: string; // The factual observation with citation
  implication: string; // What this means for the trader (non-advisory)
  type: InsightType; // For visual styling
}

export interface DigestContent {
  insights: Insight[];
  tokensToWatch: {
    address: string | null;
    symbol: string;
    name: string;
    reason: string;
    priceChange24h?: number;
    logoUri?: string;
    // Safety data
    isVerified?: boolean;
    organicScoreLabel?: 'high' | 'medium' | 'low' | null;
    audit?: TokenAudit | null;
  }[];
  generatedAt: string;
}

// Jupiter API types
export interface JupiterToken {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoURI: string;
  price: number;
  priceChange24h: number;
}

// Token safety/audit data from Jupiter
export interface TokenAudit {
  mintAuthorityDisabled?: boolean;
  freezeAuthorityDisabled?: boolean;
  lpBurnedPercentage?: number;
  topHoldersPercentage?: number;
}

export interface TokenSafety {
  isVerified: boolean;
  organicScoreLabel: 'high' | 'medium' | 'low' | null;
  audit: TokenAudit | null;
}

// Social buzz indicator
export type BuzzLevel = 'hot' | 'warm' | 'quiet';

export interface SocialBuzz {
  level: BuzzLevel;
  recentMentions: number; // Approximate count from X search
}

// Trending token data
export interface TrendingToken extends TokenSafety {
  address: string;
  symbol: string;
  name: string;
  logoURI: string;
  price: number;
  priceChange24h: number;
  volume24h: number;
  socialBuzz?: SocialBuzz | null;
  tags: string[];
}

export interface TrendingData {
  tokens: TrendingToken[];
  updatedAt: string;
}
