import { getOwner } from '@goal-tracker/db';
import { compare } from 'bcryptjs';
import { getDb } from '../db';

/**
 * Compares a password with the stored bcrypt hash, read fresh each time (QLT-12).
 * With no password set, nothing is accepted and nothing is written (QLT-14).
 */
export async function checkPassword(
  password: string,
): Promise<{ result: 'ok'; passwordHash: string } | { result: 'wrong' | 'no_password_set' }> {
  const { passwordHash } = await getOwner(getDb());
  if (!passwordHash) return { result: 'no_password_set' };
  return (await compare(password, passwordHash))
    ? { result: 'ok', passwordHash }
    : { result: 'wrong' };
}
