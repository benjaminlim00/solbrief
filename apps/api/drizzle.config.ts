import 'dotenv/config';
import { config } from 'dotenv';
import type { Config } from 'drizzle-kit';

// Load .dev.vars for local development
config({ path: '.dev.vars' });

export default {
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
} satisfies Config;
