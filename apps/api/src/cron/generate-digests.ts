import { TRADER_TYPES } from '@solbrief/shared';
import type { DigestContent } from '@solbrief/shared';
import { generateDigest } from '../services/grok';
import { createDb } from '../db';
import { digests } from '../db/schema';
import { and, eq } from 'drizzle-orm';

const JUPITER_TRENDING_API = 'https://datapi.jup.ag/v1/assets/toptrending/24h';

// Jupiter asset from trending endpoint
// See docs/jup-apis.md for full type documentation
interface TrendingAsset {
  // Always present
  id: string;
  symbol: string;
  name: string;
  decimals: number;
  tokenProgram: string;
  organicScoreLabel: 'high' | 'medium' | 'low';
  // Optional - may be missing for new/low-activity tokens
  usdPrice?: number;
  liquidity?: number;
  holderCount?: number;
  stats24h?: {
    priceChange?: number;
    buyVolume?: number;
    sellVolume?: number;
  };
}

async function fetchTrendingData(): Promise<string> {
  const res = await fetch(JUPITER_TRENDING_API);
  const data = (await res.json()) as TrendingAsset[];

  // Format top 20 trending tokens, filtering out those without price data
  return data
    .slice(0, 20)
    .filter((t) => t.usdPrice != null)
    .map((t) => {
      const price = t.usdPrice!.toFixed(6);
      const priceChange = t.stats24h?.priceChange ?? 0;
      const changeStr = `${priceChange > 0 ? '+' : ''}${priceChange.toFixed(2)}%`;
      const liquidity = t.liquidity ? `$${(t.liquidity / 1000000).toFixed(2)}M` : 'N/A';
      const holders = t.holderCount ?? 'N/A';
      return `${t.symbol} (${t.name}): $${price}, 24h: ${changeStr}, Liquidity: ${liquidity}, Holders: ${holders}`;
    })
    .join('\n');
}

export async function generateAllDigests(
  kv: KVNamespace,
  grokApiKey: string,
  databaseUrl?: string
): Promise<void> {
  console.log('Starting digest generation for all trader types...');
  const marketData = await fetchTrendingData();
  console.log('Fetched trending data from Jupiter');

  const today = new Date().toISOString().split('T')[0];
  const db = databaseUrl ? createDb(databaseUrl) : null;

  let succeeded = 0;
  let failed = 0;

  for (const traderType of TRADER_TYPES) {
    try {
      console.log(`Generating digest for ${traderType}...`);
      const digest = await generateDigest(grokApiKey, traderType, marketData);

      // Save to KV for fast access
      await kv.put(`digest:${traderType}`, JSON.stringify(digest));

      // Save to DB for historical browsing
      if (db) {
        // Upsert: delete existing for today, then insert
        await db
          .delete(digests)
          .where(
            and(eq(digests.digestDate, today), eq(digests.traderType, traderType))
          );
        await db.insert(digests).values({
          digestDate: today,
          traderType,
          content: digest as unknown as Record<string, unknown>,
        });
      }

      console.log(`Digest for ${traderType} saved.`);
      succeeded++;
    } catch (error) {
      console.error(`Failed to generate digest for ${traderType}:`, error);
      failed++;
    }
  }

  console.log(`All digests generated. Success: ${succeeded}, Failed: ${failed}`);
}
