import 'server-only';

import { getVerifiedSession } from '@/lib/firebase/session';

export async function getAuthorApiUser() {
  const session = await getVerifiedSession();
  if (!session) return { userId: null, response: Response.json({ error: 'Authentication required.' }, { status: 401 }) };
  if (session.role !== 'AUTHOR') return { userId: null, response: Response.json({ error: 'Author access required.' }, { status: 403 }) };
  return { userId: session.uid, response: null };
}
