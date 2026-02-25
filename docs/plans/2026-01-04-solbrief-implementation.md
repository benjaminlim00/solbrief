# Solbrief Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a Solana-focused crypto news dashboard with AI-generated digests tailored to trader types.

**Architecture:** Monorepo with Vite+React frontend (CF Pages) and Hono API backend (CF Workers). Clerk for auth, Neon PostgreSQL with Drizzle ORM, Cloudflare KV for digest caching, Grok API for AI generation.

**Tech Stack:** React, TypeScript, Tailwind, Zustand, React Query, Hono, Drizzle, Clerk, Cloudflare Workers/Pages/KV

---

## Phase 1: Project Scaffolding

### Task 1.1: Initialize Monorepo

**Files:**
- Create: `solbrief/package.json`
- Create: `solbrief/pnpm-workspace.yaml`
- Create: `solbrief/.gitignore`
- Create: `solbrief/.nvmrc`

**Step 1: Create root package.json**

```json
{
  "name": "solbrief",
  "private": true,
  "scripts": {
    "dev": "pnpm --parallel --filter './apps/*' dev",
    "build": "pnpm --filter './apps/*' build",
    "lint": "pnpm --filter './apps/*' lint",
    "typecheck": "pnpm --filter './apps/*' typecheck"
  },
  "devDependencies": {
    "typescript": "^5.3.0"
  },
  "packageManager": "pnpm@9.0.0"
}
```

**Step 2: Create pnpm-workspace.yaml**

```yaml
packages:
  - "apps/*"
  - "packages/*"
```

**Step 3: Create .gitignore**

```
node_modules/
dist/
.wrangler/
.env
.env.local
.dev.vars
*.log
.DS_Store
```

**Step 4: Create .nvmrc**

```
20
```

**Step 5: Verify structure**

Run: `ls -la solbrief/`

---

### Task 1.2: Scaffold Shared Package

**Files:**
- Create: `solbrief/packages/shared/package.json`
- Create: `solbrief/packages/shared/tsconfig.json`
- Create: `solbrief/packages/shared/src/types.ts`

**Step 1: Create package.json**

```json
{
  "name": "@solbrief/shared",
  "version": "0.0.1",
  "private": true,
  "main": "./src/types.ts",
  "types": "./src/types.ts",
  "scripts": {
    "typecheck": "tsc --noEmit"
  },
  "devDependencies": {
    "typescript": "^5.3.0"
  }
}
```

**Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "skipLibCheck": true,
    "declaration": true,
    "outDir": "./dist"
  },
  "include": ["src"]
}
```

**Step 3: Create types.ts**

```typescript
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
}

// Watchlist
export interface WatchlistToken {
  id: string;
  userId: string;
  tokenAddress: string;
  tokenSymbol: string;
  tokenName: string;
  addedAt: string;
}

// Digest
export interface DigestContent {
  bullets: string[];
  tokensToWatch: {
    address: string;
    symbol: string;
    name: string;
    reason: string;
    priceChange24h?: number;
  }[];
  generatedAt: string;
}

export interface Digest {
  traderType: TraderType;
  content: DigestContent;
}

export interface WatchlistDigest {
  userId: string;
  content: DigestContent;
  date: string;
}

// Jupiter API types
export interface JupiterToken {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoURI?: string;
}

export interface JupiterPrice {
  id: string;
  mintSymbol: string;
  vsToken: string;
  vsTokenSymbol: string;
  price: number;
}

// API responses
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
```

---

### Task 1.3: Scaffold Vite React App

**Files:**
- Create: `solbrief/apps/web/package.json`
- Create: `solbrief/apps/web/tsconfig.json`
- Create: `solbrief/apps/web/tsconfig.node.json`
- Create: `solbrief/apps/web/vite.config.ts`
- Create: `solbrief/apps/web/tailwind.config.ts`
- Create: `solbrief/apps/web/postcss.config.js`
- Create: `solbrief/apps/web/index.html`
- Create: `solbrief/apps/web/src/main.tsx`
- Create: `solbrief/apps/web/src/App.tsx`
- Create: `solbrief/apps/web/src/index.css`
- Create: `solbrief/apps/web/src/vite-env.d.ts`
- Create: `solbrief/apps/web/.env.example`

**Step 1: Create package.json**

```json
{
  "name": "@solbrief/web",
  "version": "0.0.1",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "lint": "eslint src --ext ts,tsx",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@clerk/clerk-react": "^5.0.0",
    "@solbrief/shared": "workspace:*",
    "@tanstack/react-query": "^5.0.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.20.0",
    "zustand": "^4.4.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@vitejs/plugin-react": "^4.2.0",
    "autoprefixer": "^10.4.0",
    "postcss": "^8.4.0",
    "tailwindcss": "^3.4.0",
    "typescript": "^5.3.0",
    "vite": "^5.0.0"
  }
}
```

**Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

**Step 3: Create tsconfig.node.json**

```json
{
  "compilerOptions": {
    "composite": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true,
    "strict": true
  },
  "include": ["vite.config.ts"]
}
```

**Step 4: Create vite.config.ts**

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

**Step 5: Create tailwind.config.ts**

```typescript
import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#0a0a0a',
        surface: '#141414',
        border: '#262626',
        muted: '#737373',
        gain: '#22c55e',
        loss: '#ef4444',
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'monospace'],
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
```

**Step 6: Create postcss.config.js**

```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

**Step 7: Create index.html**

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Solbrief - Solana News Dashboard</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

**Step 8: Create src/main.tsx**

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ClerkProvider } from '@clerk/clerk-react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './index.css';

const queryClient = new QueryClient();

const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!clerkPubKey) {
  throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY');
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ClerkProvider publishableKey={clerkPubKey}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </QueryClientProvider>
    </ClerkProvider>
  </StrictMode>
);
```

**Step 9: Create src/App.tsx**

```tsx
import { Routes, Route } from 'react-router-dom';
import { SignIn, SignUp } from '@clerk/clerk-react';

function Landing() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <h1 className="text-4xl font-bold text-white">Solbrief</h1>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/sign-in/*" element={<SignIn routing="path" path="/sign-in" />} />
      <Route path="/sign-up/*" element={<SignUp routing="path" path="/sign-up" />} />
    </Routes>
  );
}
```

**Step 10: Create src/index.css**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  @apply bg-background text-white font-sans antialiased;
}
```

**Step 11: Create src/vite-env.d.ts**

```typescript
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CLERK_PUBLISHABLE_KEY: string;
  readonly VITE_API_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
```

**Step 12: Create .env.example**

```
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
VITE_API_URL=http://localhost:8787
```

---

### Task 1.4: Scaffold Hono API

**Files:**
- Create: `solbrief/apps/api/package.json`
- Create: `solbrief/apps/api/tsconfig.json`
- Create: `solbrief/apps/api/wrangler.toml`
- Create: `solbrief/apps/api/src/index.ts`
- Create: `solbrief/apps/api/.dev.vars.example`

**Step 1: Create package.json**

```json
{
  "name": "@solbrief/api",
  "version": "0.0.1",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "wrangler dev",
    "deploy": "wrangler deploy",
    "typecheck": "tsc --noEmit",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:studio": "drizzle-kit studio"
  },
  "dependencies": {
    "@clerk/backend": "^1.0.0",
    "@solbrief/shared": "workspace:*",
    "drizzle-orm": "^0.29.0",
    "hono": "^4.0.0",
    "postgres": "^3.4.0"
  },
  "devDependencies": {
    "@cloudflare/workers-types": "^4.0.0",
    "drizzle-kit": "^0.20.0",
    "typescript": "^5.3.0",
    "wrangler": "^3.0.0"
  }
}
```

**Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "skipLibCheck": true,
    "lib": ["ES2022"],
    "types": ["@cloudflare/workers-types"],
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true
  },
  "include": ["src"]
}
```

**Step 3: Create wrangler.toml**

```toml
name = "solbrief-api"
main = "src/index.ts"
compatibility_date = "2024-01-01"

[triggers]
crons = ["0 0 */2 * *"]

[[kv_namespaces]]
binding = "KV"
id = "your-kv-namespace-id"

[[hyperdrive]]
binding = "HYPERDRIVE"
id = "your-hyperdrive-id"
```

**Step 4: Create src/index.ts**

```typescript
import { Hono } from 'hono';
import { cors } from 'hono/cors';

type Bindings = {
  KV: KVNamespace;
  HYPERDRIVE: Hyperdrive;
  CLERK_SECRET_KEY: string;
  GROK_API_KEY: string;
};

const app = new Hono<{ Bindings: Bindings }>();

app.use('/*', cors());

app.get('/', (c) => {
  return c.json({ message: 'Solbrief API' });
});

app.get('/health', (c) => {
  return c.json({ status: 'ok' });
});

export default {
  fetch: app.fetch,
  scheduled: async (event: ScheduledEvent, env: Bindings, ctx: ExecutionContext) => {
    console.log('Cron triggered:', event.cron);
    // TODO: Generate digests
  },
};
```

**Step 5: Create .dev.vars.example**

```
CLERK_SECRET_KEY=sk_test_...
GROK_API_KEY=...
DATABASE_URL=postgresql://...
```

---

### Task 1.5: Install Dependencies and Verify

**Step 1: Install all dependencies**

Run: `cd /Users/benjaminlim/code/degen-bot/solbrief && pnpm install`

**Step 2: Verify web app builds**

Run: `cd /Users/benjaminlim/code/degen-bot/solbrief && pnpm --filter web typecheck`

**Step 3: Verify api builds**

Run: `cd /Users/benjaminlim/code/degen-bot/solbrief && pnpm --filter api typecheck`

---

## CHECKPOINT 1: Project Scaffolding Complete

Stop here for review. Files created:
- Monorepo structure with pnpm workspaces
- Shared types package
- Vite React app with Tailwind, Clerk, React Query
- Hono API with Cloudflare Workers setup

---

## Phase 2: Database & API Routes

### Task 2.1: Drizzle Schema

**Files:**
- Create: `solbrief/apps/api/src/db/schema.ts`
- Create: `solbrief/apps/api/src/db/index.ts`
- Create: `solbrief/apps/api/drizzle.config.ts`

**Step 1: Create schema.ts**

```typescript
import { pgTable, text, timestamp, integer, uuid } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: text('id').primaryKey(), // Clerk user ID
  email: text('email').notNull(),
  traderType: text('trader_type').notNull().default('meme_trader'),
  subscriptionTier: text('subscription_tier').notNull().default('free'),
  stripeCustomerId: text('stripe_customer_id'),
  stripeSubscriptionId: text('stripe_subscription_id'),
  subscriptionStatus: text('subscription_status').default('none'),
  subscriptionExpiresAt: timestamp('subscription_expires_at'),
  watchlistUsage: integer('watchlist_usage').notNull().default(0),
  usageResetAt: timestamp('usage_reset_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const watchlist = pgTable('watchlist', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  tokenAddress: text('token_address').notNull(),
  tokenSymbol: text('token_symbol').notNull(),
  tokenName: text('token_name').notNull(),
  addedAt: timestamp('added_at').notNull().defaultNow(),
});
```

**Step 2: Create db/index.ts**

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

export function createDb(connectionString: string) {
  const client = postgres(connectionString);
  return drizzle(client, { schema });
}

export type Database = ReturnType<typeof createDb>;
export { schema };
```

**Step 3: Create drizzle.config.ts**

```typescript
import type { Config } from 'drizzle-kit';

export default {
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
} satisfies Config;
```

---

### Task 2.2: Clerk Auth Middleware

**Files:**
- Create: `solbrief/apps/api/src/middleware/auth.ts`

**Step 1: Create auth.ts**

```typescript
import { createMiddleware } from 'hono/factory';
import { verifyToken } from '@clerk/backend';

type Env = {
  Bindings: {
    CLERK_SECRET_KEY: string;
  };
  Variables: {
    userId: string;
  };
};

export const authMiddleware = createMiddleware<Env>(async (c, next) => {
  const authHeader = c.req.header('Authorization');

  if (!authHeader?.startsWith('Bearer ')) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const token = authHeader.slice(7);

  try {
    const payload = await verifyToken(token, {
      secretKey: c.env.CLERK_SECRET_KEY,
    });

    c.set('userId', payload.sub);
    await next();
  } catch {
    return c.json({ error: 'Invalid token' }, 401);
  }
});
```

---

### Task 2.3: User Routes

**Files:**
- Create: `solbrief/apps/api/src/routes/user.ts`

**Step 1: Create user.ts**

```typescript
import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import type { Database } from '../db';
import { users } from '../db/schema';
import type { TraderType } from '@solbrief/shared';

type Env = {
  Variables: {
    userId: string;
    db: Database;
  };
};

const userRoutes = new Hono<Env>();

// Get or create user
userRoutes.get('/', async (c) => {
  const userId = c.get('userId');
  const db = c.get('db');

  const [user] = await db.select().from(users).where(eq(users.id, userId));

  if (!user) {
    return c.json({ error: 'User not found' }, 404);
  }

  return c.json({ data: user });
});

// Create user (called on first login)
userRoutes.post('/', async (c) => {
  const userId = c.get('userId');
  const db = c.get('db');
  const body = await c.req.json<{ email: string }>();

  const [existing] = await db.select().from(users).where(eq(users.id, userId));

  if (existing) {
    return c.json({ data: existing });
  }

  const [user] = await db
    .insert(users)
    .values({
      id: userId,
      email: body.email,
      usageResetAt: new Date(),
    })
    .returning();

  return c.json({ data: user });
});

// Update user (trader type)
userRoutes.patch('/', async (c) => {
  const userId = c.get('userId');
  const db = c.get('db');
  const body = await c.req.json<{ traderType?: TraderType }>();

  const [user] = await db
    .update(users)
    .set({
      traderType: body.traderType,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId))
    .returning();

  return c.json({ data: user });
});

export { userRoutes };
```

---

### Task 2.4: Watchlist Routes

**Files:**
- Create: `solbrief/apps/api/src/routes/watchlist.ts`

**Step 1: Create watchlist.ts**

```typescript
import { Hono } from 'hono';
import { eq, and } from 'drizzle-orm';
import type { Database } from '../db';
import { watchlist } from '../db/schema';

type Env = {
  Variables: {
    userId: string;
    db: Database;
  };
};

const watchlistRoutes = new Hono<Env>();

// Get user's watchlist
watchlistRoutes.get('/', async (c) => {
  const userId = c.get('userId');
  const db = c.get('db');

  const tokens = await db
    .select()
    .from(watchlist)
    .where(eq(watchlist.userId, userId))
    .orderBy(watchlist.addedAt);

  return c.json({ data: tokens });
});

// Add token to watchlist
watchlistRoutes.post('/', async (c) => {
  const userId = c.get('userId');
  const db = c.get('db');
  const body = await c.req.json<{
    tokenAddress: string;
    tokenSymbol: string;
    tokenName: string;
  }>();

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

  return c.json({ data: token });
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
```

---

### Task 2.5: Jupiter Service

**Files:**
- Create: `solbrief/apps/api/src/services/jupiter.ts`

**Step 1: Create jupiter.ts**

```typescript
import type { JupiterToken, JupiterPrice } from '@solbrief/shared';

const JUPITER_PRICE_API = 'https://api.jup.ag/price/v2';
const JUPITER_TOKEN_LIST = 'https://token.jup.ag/all';

let tokenListCache: JupiterToken[] | null = null;
let tokenListCacheTime = 0;
const CACHE_TTL = 1000 * 60 * 60; // 1 hour

export async function getTokenPrices(
  mintAddresses: string[]
): Promise<Record<string, number>> {
  if (mintAddresses.length === 0) return {};

  const ids = mintAddresses.join(',');
  const res = await fetch(`${JUPITER_PRICE_API}?ids=${ids}`);
  const data = await res.json() as { data: Record<string, { price: number }> };

  const prices: Record<string, number> = {};
  for (const [address, info] of Object.entries(data.data)) {
    prices[address] = info.price;
  }

  return prices;
}

export async function getTokenList(): Promise<JupiterToken[]> {
  const now = Date.now();
  if (tokenListCache && now - tokenListCacheTime < CACHE_TTL) {
    return tokenListCache;
  }

  const res = await fetch(JUPITER_TOKEN_LIST);
  const tokens = await res.json() as JupiterToken[];

  tokenListCache = tokens;
  tokenListCacheTime = now;

  return tokens;
}

export async function searchTokens(query: string): Promise<JupiterToken[]> {
  const tokens = await getTokenList();
  const q = query.toLowerCase();

  return tokens
    .filter(
      (t) =>
        t.symbol.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        t.address.toLowerCase() === q
    )
    .slice(0, 20);
}
```

---

### Task 2.6: Token Search Route

**Files:**
- Create: `solbrief/apps/api/src/routes/tokens.ts`

**Step 1: Create tokens.ts**

```typescript
import { Hono } from 'hono';
import { searchTokens, getTokenPrices } from '../services/jupiter';

const tokenRoutes = new Hono();

tokenRoutes.get('/search', async (c) => {
  const query = c.req.query('q');

  if (!query || query.length < 2) {
    return c.json({ data: [] });
  }

  const tokens = await searchTokens(query);

  // Get prices for found tokens
  const addresses = tokens.map((t) => t.address);
  const prices = await getTokenPrices(addresses);

  const tokensWithPrices = tokens.map((t) => ({
    ...t,
    price: prices[t.address] ?? null,
  }));

  return c.json({ data: tokensWithPrices });
});

export { tokenRoutes };
```

---

### Task 2.7: Wire Up All Routes

**Files:**
- Modify: `solbrief/apps/api/src/index.ts`

**Step 1: Update index.ts with all routes**

```typescript
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { createDb } from './db';
import { authMiddleware } from './middleware/auth';
import { userRoutes } from './routes/user';
import { watchlistRoutes } from './routes/watchlist';
import { tokenRoutes } from './routes/tokens';

type Bindings = {
  KV: KVNamespace;
  HYPERDRIVE: Hyperdrive;
  CLERK_SECRET_KEY: string;
  GROK_API_KEY: string;
};

type Variables = {
  userId: string;
  db: ReturnType<typeof createDb>;
};

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>();

app.use('/*', cors());

// Health check (no auth)
app.get('/', (c) => c.json({ message: 'Solbrief API' }));
app.get('/health', (c) => c.json({ status: 'ok' }));

// Token search (no auth)
app.route('/api/tokens', tokenRoutes);

// Protected routes
app.use('/api/*', authMiddleware);

// Inject DB
app.use('/api/*', async (c, next) => {
  const db = createDb(c.env.HYPERDRIVE.connectionString);
  c.set('db', db);
  await next();
});

app.route('/api/user', userRoutes);
app.route('/api/watchlist', watchlistRoutes);

export default {
  fetch: app.fetch,
  scheduled: async (event: ScheduledEvent, env: Bindings, ctx: ExecutionContext) => {
    console.log('Cron triggered:', event.cron);
    // TODO: Generate digests
  },
};
```

---

## CHECKPOINT 2: Database & API Routes Complete

Stop here for review. Files created:
- Drizzle schema with users and watchlist tables
- Clerk auth middleware
- User CRUD routes
- Watchlist CRUD routes
- Jupiter token search integration

---

## Phase 3: Digest Generation

### Task 3.1: Grok Service

**Files:**
- Create: `solbrief/apps/api/src/services/grok.ts`

**Step 1: Create grok.ts**

```typescript
import type { TraderType, DigestContent } from '@solbrief/shared';

const GROK_API_URL = 'https://api.x.ai/v1/chat/completions';

const TRADER_TYPE_PROMPTS: Record<TraderType, string> = {
  meme_trader: `You are analyzing the Solana meme coin market. Focus on:
- Trending meme tokens with high volume spikes
- Social sentiment and community buzz
- Tokens showing unusual trading activity
- Potential breakout candidates based on momentum`,

  token_hunter: `You are analyzing newly launched Solana tokens. Focus on:
- Tokens launched in the last 24-48 hours
- New liquidity additions and pool creations
- Early movers with growing holder counts
- Promising new projects with solid fundamentals`,

  defi_trader: `You are analyzing Solana DeFi tokens. Focus on:
- DeFi protocol tokens and their TVL changes
- Yield opportunities and rate changes
- Protocol upgrades and new features
- Governance proposals and their market impact`,

  whale_watcher: `You are analyzing whale activity on Solana. Focus on:
- Large wallet movements and accumulation patterns
- Smart money flows between tokens
- Unusual large transactions
- Tokens being accumulated by known profitable wallets`,

  airdrop_hunter: `You are analyzing potential airdrop opportunities on Solana. Focus on:
- Protocols likely to launch tokens
- Governance token opportunities
- Points programs and their token potential
- Early protocol interactions that may qualify for airdrops`,
};

interface GrokResponse {
  choices: {
    message: {
      content: string;
    };
  }[];
}

export async function generateDigest(
  apiKey: string,
  traderType: TraderType,
  marketData: string
): Promise<DigestContent> {
  const systemPrompt = TRADER_TYPE_PROMPTS[traderType];

  const userPrompt = `Based on the following Solana market data, generate a brief digest:

${marketData}

Respond in this exact JSON format:
{
  "bullets": ["bullet 1", "bullet 2", "bullet 3", "bullet 4", "bullet 5"],
  "tokensToWatch": [
    {"symbol": "TOKEN", "name": "Token Name", "address": "mint_address", "reason": "why to watch"}
  ]
}

Keep bullets concise (1 sentence each). Include 3-5 tokens to watch with brief reasoning.`;

  const res = await fetch(GROK_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'grok-beta',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.7,
    }),
  });

  const data = (await res.json()) as GrokResponse;
  const content = data.choices[0].message.content;

  // Parse JSON from response
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Failed to parse digest response');
  }

  const parsed = JSON.parse(jsonMatch[0]) as {
    bullets: string[];
    tokensToWatch: { symbol: string; name: string; address: string; reason: string }[];
  };

  return {
    bullets: parsed.bullets,
    tokensToWatch: parsed.tokensToWatch.map((t) => ({
      address: t.address,
      symbol: t.symbol,
      name: t.name,
      reason: t.reason,
    })),
    generatedAt: new Date().toISOString(),
  };
}

export async function generateWatchlistDigest(
  apiKey: string,
  traderType: TraderType,
  watchlistData: string
): Promise<DigestContent> {
  const systemPrompt = `You are a personal crypto analyst for a ${traderType.replace('_', ' ')}.
Analyze their specific watchlist tokens and provide actionable insights.`;

  const userPrompt = `Based on the user's watchlist tokens and current market data:

${watchlistData}

Generate a personalized digest in this exact JSON format:
{
  "bullets": ["insight 1", "insight 2", "insight 3"],
  "tokensToWatch": [
    {"symbol": "TOKEN", "name": "Token Name", "address": "mint_address", "reason": "specific action to consider"}
  ]
}

Focus on actionable insights specific to their holdings. Be concise.`;

  const res = await fetch(GROK_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'grok-beta',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.7,
    }),
  });

  const data = (await res.json()) as GrokResponse;
  const content = data.choices[0].message.content;

  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Failed to parse digest response');
  }

  const parsed = JSON.parse(jsonMatch[0]) as {
    bullets: string[];
    tokensToWatch: { symbol: string; name: string; address: string; reason: string }[];
  };

  return {
    bullets: parsed.bullets,
    tokensToWatch: parsed.tokensToWatch.map((t) => ({
      address: t.address,
      symbol: t.symbol,
      name: t.name,
      reason: t.reason,
    })),
    generatedAt: new Date().toISOString(),
  };
}
```

---

### Task 3.2: Digest Routes

**Files:**
- Create: `solbrief/apps/api/src/routes/digest.ts`

**Step 1: Create digest.ts**

```typescript
import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import type { Database } from '../db';
import { users, watchlist } from '../db/schema';
import { generateWatchlistDigest } from '../services/grok';
import { getTokenPrices } from '../services/jupiter';
import type { DigestContent, TraderType } from '@solbrief/shared';

type Bindings = {
  KV: KVNamespace;
  GROK_API_KEY: string;
};

type Variables = {
  userId: string;
  db: Database;
};

const digestRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>();

// Get base digest for user's trader type
digestRoutes.get('/', async (c) => {
  const userId = c.get('userId');
  const db = c.get('db');

  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) {
    return c.json({ error: 'User not found' }, 404);
  }

  const digest = await c.env.KV.get(`digest:${user.traderType}`, 'json');

  if (!digest) {
    return c.json({ error: 'Digest not available yet' }, 404);
  }

  return c.json({ data: digest });
});

// Get cached watchlist digest for today
digestRoutes.get('/watchlist', async (c) => {
  const userId = c.get('userId');
  const today = new Date().toISOString().split('T')[0];

  const digest = await c.env.KV.get(`watchlist_digest:${userId}:${today}`, 'json');

  if (!digest) {
    return c.json({ data: null });
  }

  return c.json({ data: digest });
});

// Generate watchlist digest (checks usage limits)
digestRoutes.post('/watchlist', async (c) => {
  const userId = c.get('userId');
  const db = c.get('db');
  const today = new Date().toISOString().split('T')[0];

  // Check if already generated today
  const existingDigest = await c.env.KV.get(
    `watchlist_digest:${userId}:${today}`,
    'json'
  );
  if (existingDigest) {
    return c.json({ data: existingDigest });
  }

  // Get user
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) {
    return c.json({ error: 'User not found' }, 404);
  }

  // Check usage limits for free tier
  if (user.subscriptionTier === 'free') {
    // Reset usage if needed
    const resetAt = user.usageResetAt ? new Date(user.usageResetAt) : new Date();
    const now = new Date();

    if (now > resetAt) {
      // Reset usage
      const nextReset = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      await db
        .update(users)
        .set({ watchlistUsage: 0, usageResetAt: nextReset })
        .where(eq(users.id, userId));
      user.watchlistUsage = 0;
    }

    if (user.watchlistUsage >= 5) {
      return c.json(
        { error: 'Monthly limit reached. Upgrade to Pro for daily digests.' },
        429
      );
    }
  }

  // Get user's watchlist
  const tokens = await db
    .select()
    .from(watchlist)
    .where(eq(watchlist.userId, userId));

  if (tokens.length === 0) {
    return c.json({ error: 'Add tokens to your watchlist first' }, 400);
  }

  // Get prices for watchlist tokens
  const addresses = tokens.map((t) => t.tokenAddress);
  const prices = await getTokenPrices(addresses);

  // Build market data string
  const watchlistData = tokens
    .map((t) => {
      const price = prices[t.tokenAddress];
      return `${t.tokenSymbol} (${t.tokenName}): $${price ?? 'N/A'}`;
    })
    .join('\n');

  // Generate digest
  const digest = await generateWatchlistDigest(
    c.env.GROK_API_KEY,
    user.traderType as TraderType,
    watchlistData
  );

  // Cache in KV (expires in 24 hours)
  await c.env.KV.put(
    `watchlist_digest:${userId}:${today}`,
    JSON.stringify(digest),
    { expirationTtl: 86400 }
  );

  // Increment usage for free tier
  if (user.subscriptionTier === 'free') {
    await db
      .update(users)
      .set({ watchlistUsage: user.watchlistUsage + 1 })
      .where(eq(users.id, userId));
  }

  return c.json({ data: digest });
});

export { digestRoutes };
```

---

### Task 3.3: Cron Job for Base Digests

**Files:**
- Create: `solbrief/apps/api/src/cron/generate-digests.ts`
- Modify: `solbrief/apps/api/src/index.ts`

**Step 1: Create generate-digests.ts**

```typescript
import { TRADER_TYPES, type TraderType } from '@solbrief/shared';
import { generateDigest } from '../services/grok';

const JUPITER_TRENDING_API = 'https://datapi.jup.ag/v1/assets/toptrending/24h';

interface TrendingAsset {
  id: string;
  symbol: string;
  name: string;
  usdPrice: number;
  liquidity: number;
  holderCount: number;
  stats24h: {
    priceChange: number;
    buyVolume: number;
    sellVolume: number;
  };
}

async function fetchTrendingData(): Promise<string> {
  const res = await fetch(JUPITER_TRENDING_API);
  const data = (await res.json()) as TrendingAsset[];

  // Format top 20 trending tokens
  return data
    .slice(0, 20)
    .map(
      (t) =>
        `${t.symbol} (${t.name}): $${t.usdPrice.toFixed(6)}, ` +
        `24h: ${t.stats24h.priceChange > 0 ? '+' : ''}${t.stats24h.priceChange.toFixed(2)}%, ` +
        `Liquidity: $${(t.liquidity / 1000000).toFixed(2)}M, ` +
        `Holders: ${t.holderCount}`
    )
    .join('\n');
}

export async function generateAllDigests(
  kv: KVNamespace,
  grokApiKey: string
): Promise<void> {
  const marketData = await fetchTrendingData();

  for (const traderType of TRADER_TYPES) {
    try {
      console.log(`Generating digest for ${traderType}...`);
      const digest = await generateDigest(grokApiKey, traderType, marketData);

      await kv.put(`digest:${traderType}`, JSON.stringify(digest));
      console.log(`Digest for ${traderType} saved.`);
    } catch (error) {
      console.error(`Failed to generate digest for ${traderType}:`, error);
    }
  }
}
```

**Step 2: Update index.ts to use cron handler**

```typescript
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { createDb } from './db';
import { authMiddleware } from './middleware/auth';
import { userRoutes } from './routes/user';
import { watchlistRoutes } from './routes/watchlist';
import { tokenRoutes } from './routes/tokens';
import { digestRoutes } from './routes/digest';
import { generateAllDigests } from './cron/generate-digests';

type Bindings = {
  KV: KVNamespace;
  HYPERDRIVE: Hyperdrive;
  CLERK_SECRET_KEY: string;
  GROK_API_KEY: string;
};

type Variables = {
  userId: string;
  db: ReturnType<typeof createDb>;
};

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>();

app.use('/*', cors());

// Health check (no auth)
app.get('/', (c) => c.json({ message: 'Solbrief API' }));
app.get('/health', (c) => c.json({ status: 'ok' }));

// Token search (no auth)
app.route('/api/tokens', tokenRoutes);

// Protected routes
app.use('/api/*', authMiddleware);

// Inject DB
app.use('/api/*', async (c, next) => {
  const db = createDb(c.env.HYPERDRIVE.connectionString);
  c.set('db', db);
  await next();
});

app.route('/api/user', userRoutes);
app.route('/api/watchlist', watchlistRoutes);
app.route('/api/digest', digestRoutes);

export default {
  fetch: app.fetch,
  scheduled: async (
    event: ScheduledEvent,
    env: Bindings,
    ctx: ExecutionContext
  ) => {
    console.log('Cron triggered:', event.cron);
    ctx.waitUntil(generateAllDigests(env.KV, env.GROK_API_KEY));
  },
};
```

---

## CHECKPOINT 3: Digest Generation Complete

Stop here for review. Files created:
- Grok service with trader-type-specific prompts
- Digest routes (base + watchlist with usage limits)
- Cron job for generating base digests

---

## Phase 4: Frontend Implementation

(Remaining tasks for frontend components, pages, and styling...)

---

## Future Phases

- Phase 5: Settings & Subscription UI
- Phase 6: Mobile Responsiveness
- Phase 7: Testing & Error Handling
