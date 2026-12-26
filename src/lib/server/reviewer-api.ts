import 'server-only';

import { getVerifiedSession } from '@/lib/firebase/session';

export async function getReviewerApiUser() {
  const session = await getVerifiedSession();
  if (!session) return { ok: false as const, response: Response.json({ error: 'Authentication required.' }, { status: 401 }) };
  if (session.role !== 'REVIEWER') {
    return { ok: false as const, response: Response.json({ error: 'Reviewer access required.' }, { status: 403 }) };
  }
  return { ok: true as const, userId: session.uid };
}
