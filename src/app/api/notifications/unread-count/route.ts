import { NextResponse } from 'next/server';
import { getUnreadCount } from '@/lib/data/author';
import { getAuthorApiUser } from '@/lib/server/author-api';

export const runtime = 'nodejs';

export async function GET() {
  const auth = await getAuthorApiUser();
  if (!auth.ok) return auth.response;
  const { userId } = auth;
  try {
    const unreadCount = await getUnreadCount(userId);
    return NextResponse.json({ unreadCount }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return NextResponse.json({ error: 'Could not load notifications.' }, { status: 500 });
  }
}
