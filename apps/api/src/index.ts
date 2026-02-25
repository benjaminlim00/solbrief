import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { createDb } from './db';
import { authMiddleware } from './middleware/auth';
import { publicRateLimit, authRateLimit } from './middleware/rate-limit';
import { userRoutes } from './routes/user';
import { watchlistRoutes } from './routes/watchlist';
import { tokenRoutes } from './routes/tokens';
import { trendingRoutes } from './routes/trending';
import { digestRoutes } from './routes/digest';
import { generateAllDigests } from './cron/generate-digests';
import type { Env, Bindings } from './types';

const app = new Hono<Env>();

app.use('/*', cors());

// Health check (no auth)
app.get('/', (c) => c.json({ message: 'Solbrief API' }));
app.get('/health', (c) => c.json({ status: 'ok' }));

// Manual cron trigger for generating base digests
// Requires CRON_SECRET for authentication - useful for testing without waiting for scheduled cron
// Usage: curl -X POST -H "Authorization: Bearer $CRON_SECRET" /cron/generate-digests
app.post('/cron/generate-digests', async (c) => {
  const authHeader = c.req.header('Authorization');
  if (authHeader !== `Bearer ${c.env.CRON_SECRET}`) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const dbUrl = c.env.HYPERDRIVE?.connectionString || c.env.DATABASE_URL;
  await generateAllDigests(c.env.SOLBRIEF_KV, c.env.GROK_API_KEY, dbUrl);
  return c.json({ message: "Digests generation triggered" });
});

// Token search - no auth required since it's just searching Jupiter's public API
// Apply public rate limit (100 req/min per IP)
app.use('/api/tokens/*', publicRateLimit);
app.route('/api/tokens', tokenRoutes);

// Trending tokens - no auth required
// Apply public rate limit (100 req/min per IP)
app.use('/api/trending/*', publicRateLimit);
app.route('/api/trending', trendingRoutes);

// All other /api/* routes require authentication
app.use('/api/*', authMiddleware);
// Apply authenticated rate limit (60 req/min per user)
app.use('/api/*', authRateLimit);

// Database connection middleware
// Uses Hyperdrive (connection pooling) in production, falls back to direct DATABASE_URL for local dev
app.use('/api/*', async (c, next) => {
  const connectionString = c.env.HYPERDRIVE?.connectionString || c.env.DATABASE_URL;
  if (!connectionString) {
    return c.json({ error: 'Database not configured' }, 500);
  }
  const db = createDb(connectionString);
  c.set('db', db);
  await next();
});

app.route('/api/user', userRoutes);
app.route('/api/watchlist', watchlistRoutes);
app.route('/api/digest', digestRoutes);

// Cron jobs
export default {
  fetch: app.fetch,
  scheduled: async (event: ScheduledEvent, env: Bindings, ctx: ExecutionContext) => {
    console.log('Cron triggered:', event.cron);
    const dbUrl = env.HYPERDRIVE?.connectionString || env.DATABASE_URL;
    ctx.waitUntil(generateAllDigests(env.SOLBRIEF_KV, env.GROK_API_KEY, dbUrl));
  },
};
