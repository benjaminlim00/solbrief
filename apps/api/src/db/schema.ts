import { pgTable, text, timestamp, integer, uuid, date, jsonb } from 'drizzle-orm/pg-core';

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

// Historical digests stored for browsing past AI insights
export const digests = pgTable('digests', {
  id: uuid('id').primaryKey().defaultRandom(),
  digestDate: date('digest_date').notNull(),
  traderType: text('trader_type').notNull(),
  content: jsonb('content').notNull(), // DigestContent JSON
  createdAt: timestamp('created_at').notNull().defaultNow(),
});
