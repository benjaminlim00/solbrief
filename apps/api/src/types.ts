import type { Database } from './db';

export type Bindings = {
  SOLBRIEF_KV: KVNamespace;
  HYPERDRIVE?: Hyperdrive;
  DATABASE_URL?: string;
  CLERK_SECRET_KEY: string;
  GROK_API_KEY: string;
  CRON_SECRET: string;
  ADMIN_EMAILS: string;
};

export type Variables = {
  userId: string;
  db: Database;
};

export type Env = {
  Bindings: Bindings;
  Variables: Variables;
};
