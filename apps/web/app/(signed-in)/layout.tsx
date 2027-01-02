import type { ReactNode } from 'react';
import { requireSession } from '../../src/auth/guard';

/**
 * Checked here as well as in each page. A loading screen is sent before a page runs, so
 * without this a signed-out visitor would get a 200 and then a redirect inside the stream.
 */
export default async function SignedInLayout({ children }: { children: ReactNode }) {
  await requireSession();
  return children;
}
