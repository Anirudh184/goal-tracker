/**
 * The one `users` row (TEC-02). The web app and the worker read it only through here, on
 * every use, so a password changed in the database works at once (QLT-12).
 */
import { users } from './schema.js';
import type { Db } from './client.js';

export interface Owner {
  /** A bcrypt hash, or empty until a password is set (QLT-14). */
  passwordHash: string;
  timeZone: string;
  /** `HH:mm:ss`. */
  eveningTime: string;
}

export async function getOwner(db: Db): Promise<Owner> {
  const [owner] = await db
    .select({
      passwordHash: users.passwordHash,
      timeZone: users.timeZone,
      eveningTime: users.eveningTime,
    })
    .from(users);
  if (!owner) throw new Error('the owner row is missing: run pnpm db:migrate');
  return owner;
}
