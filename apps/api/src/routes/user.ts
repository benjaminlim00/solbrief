import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { users } from '../db/schema';
import type { Env } from '../types';
import type { TraderType } from '@solbrief/shared';

function isAdmin(email: string, adminEmails: string): boolean {
  const admins = adminEmails.split(',').map((e) => e.trim().toLowerCase());
  return admins.includes(email.toLowerCase());
}

const userRoutes = new Hono<Env>();

// Get or create user
userRoutes.get('/', async (c) => {
  const userId = c.get('userId');
  const db = c.get('db');

  const [user] = await db.select().from(users).where(eq(users.id, userId));

  if (!user) {
    return c.json({ error: 'User not found' }, 404);
  }

  return c.json({ data: { ...user, isAdmin: isAdmin(user.email, c.env.ADMIN_EMAILS) } });
});

// Create user (called on first login)
// NOTE: Email is sent from client because Clerk JWT doesn't include it by default.
// The userId is verified by Clerk, but email is trusted from client.
// For stricter validation, consider fetching email from Clerk Users API.
userRoutes.post('/', async (c) => {
  const userId = c.get('userId');
  const db = c.get('db');
  const body = await c.req.json<{ email: string }>();

  if (!body.email || typeof body.email !== 'string' || !body.email.includes('@')) {
    return c.json({ error: 'Valid email is required' }, 400);
  }

  const [existing] = await db.select().from(users).where(eq(users.id, userId));

  if (existing) {
    return c.json({ data: { ...existing, isAdmin: isAdmin(existing.email, c.env.ADMIN_EMAILS) } });
  }

  const [user] = await db
    .insert(users)
    .values({
      id: userId,
      email: body.email,
      usageResetAt: new Date(),
    })
    .returning();

  return c.json({ data: { ...user, isAdmin: isAdmin(user.email, c.env.ADMIN_EMAILS) } });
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

  return c.json({ data: { ...user, isAdmin: isAdmin(user.email, c.env.ADMIN_EMAILS) } });
});

export { userRoutes };
