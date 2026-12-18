import 'server-only';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getFirebaseAdminAuth } from '@/lib/firebase/admin';

export const FIREBASE_SESSION_COOKIE = 'firebase_session';

export async function getVerifiedSession() {
  const sessionCookie = (await cookies()).get(FIREBASE_SESSION_COOKIE)?.value;
  if (!sessionCookie) return null;

  try {
    return await getFirebaseAdminAuth().verifySessionCookie(sessionCookie, true);
  } catch {
    return null;
  }
}

export async function requireRole(role: 'AUTHOR' | 'REVIEWER' | 'EDITOR' | 'ADMIN') {
  const session = await getVerifiedSession();
  if (!session) redirect('/login');
  if (session.role !== role) redirect('/unauthorized');
  return session;
}
