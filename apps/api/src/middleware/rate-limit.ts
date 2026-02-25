import type { Context, Next } from 'hono';
import type { Env } from '../types';

interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Max requests per window
  keyPrefix: string; // KV key prefix
}

// Default rate limit configs for different endpoint types
export const RATE_LIMITS = {
  // Public endpoints - more lenient (100 requests per minute)
  public: {
    windowMs: 60_000,
    maxRequests: 100,
    keyPrefix: 'ratelimit:public',
  },
  // Authenticated endpoints - per user (60 requests per minute)
  authenticated: {
    windowMs: 60_000,
    maxRequests: 60,
    keyPrefix: 'ratelimit:auth',
  },
  // AI digest generation - stricter (5 requests per 10 minutes per user)
  digestGeneration: {
    windowMs: 600_000,
    maxRequests: 5,
    keyPrefix: 'ratelimit:digest',
  },
} as const;

function getClientIdentifier(c: Context<Env>, isAuthenticated: boolean): string {
  // For authenticated endpoints, use userId
  if (isAuthenticated) {
    const userId = c.get('userId');
    if (userId) return userId;
  }

  // For public endpoints, use CF-Connecting-IP or X-Forwarded-For
  const cfIp = c.req.header('CF-Connecting-IP');
  if (cfIp) return cfIp;

  const forwarded = c.req.header('X-Forwarded-For');
  if (forwarded) return forwarded.split(',')[0].trim();

  // Fallback
  return 'unknown';
}

export function createRateLimiter(config: RateLimitConfig) {
  return async function rateLimitMiddleware(c: Context<Env>, next: Next) {
    const kv = c.env.SOLBRIEF_KV;
    const isAuthenticated = config.keyPrefix.includes('auth') || config.keyPrefix.includes('digest');
    const identifier = getClientIdentifier(c, isAuthenticated);

    // Create a time window key (e.g., "ratelimit:public:192.168.1.1:1704067200000")
    const windowStart = Math.floor(Date.now() / config.windowMs) * config.windowMs;
    const key = `${config.keyPrefix}:${identifier}:${windowStart}`;

    // Get current count
    const currentCount = await kv.get(key);
    const count = currentCount ? parseInt(currentCount, 10) : 0;

    // Check if rate limit exceeded
    if (count >= config.maxRequests) {
      const resetTime = windowStart + config.windowMs;
      const retryAfter = Math.ceil((resetTime - Date.now()) / 1000);

      return c.json(
        {
          error: 'Too Many Requests',
          message: 'Rate limit exceeded. Please try again later.',
          retryAfter,
        },
        429,
        {
          'Retry-After': String(retryAfter),
          'X-RateLimit-Limit': String(config.maxRequests),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': String(Math.ceil(resetTime / 1000)),
        }
      );
    }

    // Increment count
    const ttlSeconds = Math.ceil(config.windowMs / 1000) + 1; // Add 1 second buffer
    await kv.put(key, String(count + 1), { expirationTtl: ttlSeconds });

    // Add rate limit headers to response
    const remaining = config.maxRequests - count - 1;
    c.header('X-RateLimit-Limit', String(config.maxRequests));
    c.header('X-RateLimit-Remaining', String(Math.max(0, remaining)));
    c.header('X-RateLimit-Reset', String(Math.ceil((windowStart + config.windowMs) / 1000)));

    await next();
  };
}

// Pre-configured middleware instances
export const publicRateLimit = createRateLimiter(RATE_LIMITS.public);
export const authRateLimit = createRateLimiter(RATE_LIMITS.authenticated);
export const digestRateLimit = createRateLimiter(RATE_LIMITS.digestGeneration);
