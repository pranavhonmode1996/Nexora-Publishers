import 'server-only';

import { getVerifiedSession } from '@/lib/firebase/session';

export async function getAdminApiUser() {
  const session = await getVerifiedSession();
  if (!session) return { ok: false as const, response: Response.json({ error: 'Authentication required.' }, { status: 401 }) };
  if (session.role !== 'ADMIN') return { ok: false as const, response: Response.json({ error: 'Administrator access required.' }, { status: 403 }) };
  return { ok: true as const, userId: session.uid };
}
