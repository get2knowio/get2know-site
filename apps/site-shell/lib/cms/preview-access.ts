import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { getCms } from './payload';

/** Is the person asking signed in to the CMS? An assistant's key doesn't count. */
export async function isSignedIn(): Promise<boolean> {
  const cms = await getCms();
  const { user } = await cms.auth({ headers: await headers() });
  return user?.collection === 'users';
}

/**
 * Previews are for people signed in to the CMS (spec 014, FR-004). Call this
 * before reading anything, so that the answer is the same whether or not there
 * is a draft at the address.
 */
export async function requireSignIn(path: string): Promise<void> {
  if (!(await isSignedIn())) redirect(`/admin/login?redirect=${encodeURIComponent(path)}`);
}
