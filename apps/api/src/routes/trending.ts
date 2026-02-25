import { Hono } from 'hono';
import type { Env } from '../types';
import type { SocialBuzz } from '@solbrief/shared';
// import { fetchSocialBuzz } from '../services/social-buzz';

const JUPITER_TRENDING_API = 'https://datapi.jup.ag/v1/assets/toptrending/24h';
const CACHE_KEY = 'trending:24h';
// const BUZZ_CACHE_KEY = 'trending:buzz';
const CACHE_TTL_SECONDS = 3600; // 1 hour
// const BUZZ_CACHE_TTL_SECONDS = 21600; // 6 hours

// Jupiter trending response from datapi
interface JupiterTrendingAsset {
  id: string;
  name: string;
  symbol: string;
  decimals: number;
  icon?: string;
  usdPrice?: number;
  liquidity?: number;
  mcap?: number;
  stats24h?: {
    volume?: number;
    buyVolume?: number;
    sellVolume?: number;
    priceChange?: number;
  };
  // Safety/audit fields
  isVerified?: boolean;
  tags?: string[];
  organicScoreLabel?: 'high' | 'medium' | 'low';
  audit?: {
    mintAuthorityDisabled?: boolean;
    freezeAuthorityDisabled?: boolean;
    lpBurnedPercentage?: number;
    topHoldersPercentage?: number;
  };
}

// Response format for the trending endpoint
interface TrendingToken {
  address: string;
  symbol: string;
  name: string;
  logoURI: string;
  price: number;
  priceChange24h: number;
  volume24h: number;
  // Safety fields
  isVerified: boolean;
  organicScoreLabel: 'high' | 'medium' | 'low' | null;
  audit: {
    mintAuthorityDisabled?: boolean;
    freezeAuthorityDisabled?: boolean;
    lpBurnedPercentage?: number;
    topHoldersPercentage?: number;
  } | null;
  // Social buzz
  socialBuzz?: SocialBuzz | null;
  // Tags for filtering
  tags: string[];
}

function mapToTrendingToken(asset: JupiterTrendingAsset): TrendingToken {
  const isVerified = asset.isVerified || asset.tags?.includes('verified') || false;
  // Volume can be direct or calculated from buy + sell
  const volume =
    asset.stats24h?.volume ??
    ((asset.stats24h?.buyVolume ?? 0) + (asset.stats24h?.sellVolume ?? 0));

  return {
    address: asset.id,
    symbol: asset.symbol,
    name: asset.name,
    logoURI: asset.icon ?? '',
    price: asset.usdPrice ?? 0,
    priceChange24h: asset.stats24h?.priceChange ?? 0,
    volume24h: volume,
    isVerified,
    organicScoreLabel: asset.organicScoreLabel ?? null,
    audit: asset.audit ?? null,
    tags: asset.tags ?? [],
  };
}

async function fetchTrendingFromJupiter(): Promise<TrendingToken[]> {
  const res = await fetch(JUPITER_TRENDING_API);
  if (!res.ok) {
    console.error('Jupiter trending fetch failed:', res.status, res.statusText);
    return [];
  }

  const assets = (await res.json()) as JupiterTrendingAsset[];
  return assets.map(mapToTrendingToken);
}

export const trendingRoutes = new Hono<Env>();

// GET /api/trending - Get trending tokens (no auth required)
trendingRoutes.get('/', async (c) => {
  const kv = c.env.SOLBRIEF_KV;
  // const grokApiKey = c.env.GROK_API_KEY;

  // Check cache first
  const cached = await kv.get(CACHE_KEY);
  if (cached) {
    const data = JSON.parse(cached) as { tokens: TrendingToken[]; updatedAt: string };
    return c.json({ data });
  }

  // Fetch fresh data
  const tokens = await fetchTrendingFromJupiter();

  // Social buzz disabled - uncomment to re-enable
  // let buzzMap: Map<string, SocialBuzz> | null = null;
  // const cachedBuzz = await kv.get(BUZZ_CACHE_KEY);
  //
  // if (cachedBuzz) {
  //   const buzzData = JSON.parse(cachedBuzz) as Record<string, SocialBuzz>;
  //   buzzMap = new Map(Object.entries(buzzData));
  // } else if (grokApiKey) {
  //   // Fetch buzz data for top 10 tokens (matches UI)
  //   const symbols = tokens.slice(0, 10).map((t) => t.symbol);
  //   buzzMap = await fetchSocialBuzz(grokApiKey, symbols);
  //
  //   // Cache buzz data
  //   if (buzzMap.size > 0) {
  //     const buzzObj = Object.fromEntries(buzzMap);
  //     await kv.put(BUZZ_CACHE_KEY, JSON.stringify(buzzObj), {
  //       expirationTtl: BUZZ_CACHE_TTL_SECONDS,
  //     });
  //   }
  // }
  //
  // // Merge buzz data into tokens
  // if (buzzMap && buzzMap.size > 0) {
  //   tokens = tokens.map((token) => ({
  //     ...token,
  //     socialBuzz: buzzMap!.get(token.symbol.toUpperCase()) ?? null,
  //   }));
  // }

  const updatedAt = new Date().toISOString();
  const data = { tokens, updatedAt };

  // Cache for 5 minutes
  await kv.put(CACHE_KEY, JSON.stringify(data), { expirationTtl: CACHE_TTL_SECONDS });

  return c.json({ data });
});
