import { Hono } from 'hono';
import { eq, and } from 'drizzle-orm';
import { watchlist } from '../db/schema';
import { getTokensByAddresses } from '../services/jupiter';
import type { Env } from '../types';

const watchlistRoutes = new Hono<Env>();

// Get user's watchlist with prices, logos, and 24h change
watchlistRoutes.get('/', async (c) => {
  const userId = c.get('userId');
  const db = c.get('db');

  const tokens = await db
    .select()
    .from(watchlist)
    .where(eq(watchlist.userId, userId))
    .orderBy(watchlist.addedAt);

  if (tokens.length === 0) {
    return c.json({ data: [] });
  }

  // Fetch enriched token data (price, logo, 24h change)
  const addresses = tokens.map((t) => t.tokenAddress);
  const tokenData = await getTokensByAddresses(addresses);

  // Enrich tokens with market data
  const enrichedTokens = tokens.map((token) => {
    const data = tokenData.get(token.tokenAddress);
    return {
      ...token,
      price: data?.price ?? null,
      priceChange24h: data?.priceChange24h ?? null,
      logoUri: data?.logoURI ?? null,
    };
  });

  return c.json({ data: enrichedTokens });
});

// Add token to watchlist
// Returns the new token with enriched data (price, logo, 24h change) so the
// frontend can immediately display it without needing to refetch the whole list
watchlistRoutes.post('/', async (c) => {
  const userId = c.get('userId');
  const db = c.get('db');
  const body = await c.req.json<{
    tokenAddress: string;
    tokenSymbol: string;
    tokenName: string;
  }>();

  // Validate required fields
  if (!body.tokenAddress || typeof body.tokenAddress !== 'string' || body.tokenAddress.length < 32) {
    return c.json({ error: 'Valid token address is required' }, 400);
  }
  if (!body.tokenSymbol || typeof body.tokenSymbol !== 'string' || body.tokenSymbol.length === 0) {
    return c.json({ error: 'Token symbol is required' }, 400);
  }
  if (!body.tokenName || typeof body.tokenName !== 'string' || body.tokenName.length === 0) {
    return c.json({ error: 'Token name is required' }, 400);
  }

  // Check if already exists
  const [existing] = await db
    .select()
    .from(watchlist)
    .where(
      and(
        eq(watchlist.userId, userId),
        eq(watchlist.tokenAddress, body.tokenAddress)
      )
    );

  if (existing) {
    return c.json({ error: 'Token already in watchlist' }, 400);
  }

  const [token] = await db
    .insert(watchlist)
    .values({
      userId,
      tokenAddress: body.tokenAddress,
      tokenSymbol: body.tokenSymbol,
      tokenName: body.tokenName,
    })
    .returning();

  // Fetch enriched data (price, logo, etc.) from Jupiter
  // If Jupiter doesn't have this token (new/obscure), values will be null
  // Frontend handles null gracefully with fallback displays
  const tokenData = await getTokensByAddresses([body.tokenAddress]);
  const data = tokenData.get(body.tokenAddress);

  return c.json({
    data: {
      ...token,
      price: data?.price ?? null,
      priceChange24h: data?.priceChange24h ?? null,
      logoUri: data?.logoURI ?? null,
    },
  });
});

// Remove token from watchlist
watchlistRoutes.delete('/:address', async (c) => {
  const userId = c.get('userId');
  const db = c.get('db');
  const address = c.req.param('address');

  await db
    .delete(watchlist)
    .where(
      and(eq(watchlist.userId, userId), eq(watchlist.tokenAddress, address))
    );

  return c.json({ success: true });
});

export { watchlistRoutes };
