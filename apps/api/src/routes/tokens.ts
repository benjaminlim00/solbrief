import { Hono } from 'hono';
import { searchTokens } from '../services/jupiter';

const tokenRoutes = new Hono();

// Search tokens - returns enriched data (price, logo, 24h change)
tokenRoutes.get('/search', async (c) => {
  const query = c.req.query('q');

  if (!query) {
    return c.json({ data: [] });
  }

  const tokens = await searchTokens(query);
  return c.json({ data: tokens });
});

export { tokenRoutes };
