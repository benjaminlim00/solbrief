// Jupiter's datapi provides enriched token data including price, logo, and market stats
// This is the primary source for token metadata in the application
const JUPITER_SEARCH_API = 'https://datapi.jup.ag/v1/assets/search';

// Jupiter asset response from datapi
// See docs/jup-apis.md for full type documentation
interface JupiterAsset {
  // Always present
  id: string;
  name: string;
  symbol: string;
  decimals: number;
  tokenProgram: string;
  organicScoreLabel: 'high' | 'medium' | 'low';
  // Optional - may be missing for new/obscure tokens
  icon?: string;
  usdPrice?: number;
  mcap?: number;
  liquidity?: number;
  holderCount?: number;
  stats24h?: {
    priceChange?: number;
  };
  // Safety/audit fields
  isVerified?: boolean;
  tags?: string[];
  audit?: {
    mintAuthorityDisabled?: boolean;
    freezeAuthorityDisabled?: boolean;
    lpBurnedPercentage?: number;
    topHoldersPercentage?: number;
  };
}

// Enriched token data returned to frontend
export interface EnrichedToken {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoURI: string;
  price: number;
  priceChange24h: number;
  mcap: number;
  liquidity: number;
  holderCount: number;
  // Safety fields
  isVerified: boolean;
  organicScoreLabel: 'high' | 'medium' | 'low' | null;
  audit: {
    mintAuthorityDisabled?: boolean;
    freezeAuthorityDisabled?: boolean;
    lpBurnedPercentage?: number;
    topHoldersPercentage?: number;
  } | null;
}

// Maps Jupiter API response to our internal token format
// Uses nullish coalescing (??) to provide defaults because:
// - New tokens may not have stats24h data yet
// - Some fields may be null/undefined in the API response
// - We want to guarantee non-null values in our type system
function mapAssetToToken(asset: JupiterAsset): EnrichedToken {
  const isVerified = asset.isVerified || asset.tags?.includes('verified') || false;

  return {
    address: asset.id,
    symbol: asset.symbol,
    name: asset.name,
    decimals: asset.decimals,
    logoURI: asset.icon ?? '',
    price: asset.usdPrice ?? 0,
    priceChange24h: asset.stats24h?.priceChange ?? 0,
    mcap: asset.mcap ?? 0,
    liquidity: asset.liquidity ?? 0,
    holderCount: asset.holderCount ?? 0,
    isVerified,
    organicScoreLabel: asset.organicScoreLabel ?? null,
    audit: asset.audit ?? null,
  };
}

export async function searchTokens(query: string): Promise<EnrichedToken[]> {
  const res = await fetch(`${JUPITER_SEARCH_API}?query=${encodeURIComponent(query)}`);

  if (!res.ok) {
    console.error('Search failed:', res.status, res.statusText);
    return [];
  }

  const assets = (await res.json()) as JupiterAsset[];
  return assets.slice(0, 20).map(mapAssetToToken);
}

// Fetches token data for multiple addresses using batch query
// Returns a Map where keys are addresses - if a token isn't found, it won't be in the Map
// This is intentional: callers should check if the address exists in the Map
// and handle missing tokens appropriately (e.g., fallback to null values)
export async function getTokensByAddresses(addresses: string[]): Promise<Map<string, EnrichedToken>> {
  const results = new Map<string, EnrichedToken>();
  if (addresses.length === 0) return results;

  try {
    // Search API accepts comma-separated addresses
    const query = addresses.join(',');
    const res = await fetch(`${JUPITER_SEARCH_API}?query=${encodeURIComponent(query)}`);
    if (!res.ok) {
      console.error('Batch token fetch failed:', res.status, res.statusText);
      return results;
    }

    const assets = (await res.json()) as JupiterAsset[];
    const addressSet = new Set(addresses);

    for (const asset of assets) {
      // Only include exact matches from our requested addresses
      if (addressSet.has(asset.id)) {
        results.set(asset.id, mapAssetToToken(asset));
      }
    }
  } catch (err) {
    console.error('Failed to fetch tokens:', err);
  }

  return results;
}

// Keep for backwards compatibility with digest generation
export async function getTokenPrices(
  mintAddresses: string[]
): Promise<Record<string, number>> {
  const tokens = await getTokensByAddresses(mintAddresses);
  const prices: Record<string, number> = {};

  for (const [address, token] of tokens) {
    if (token.price) {
      prices[address] = token.price;
    }
  }

  return prices;
}
