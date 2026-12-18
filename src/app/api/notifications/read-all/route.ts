import { NextResponse } from 'next/server';
import { markAllAuthorNotificationsRead } from '@/lib/data/author';
import { getAuthorApiUser } from '@/lib/server/author-api';

export const runtime = 'nodejs';

export async function POST() {
  const { userId, response } = await getAuthorApiUser();
  if (!userId) return response;
  try {
    await markAllAuthorNotificationsRead(userId);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Could not update notifications.' }, { status: 500 });
  }
}
