import { NextResponse } from 'next/server';
import { getUnreadCount } from '@/lib/data/author';
import { getAuthorApiUser } from '@/lib/server/author-api';

export const runtime = 'nodejs';

export async function GET() {
  const { userId, response } = await getAuthorApiUser();
  if (!userId) return response;
  try {
    const unreadCount = await getUnreadCount(userId);
    return NextResponse.json({ unreadCount }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return NextResponse.json({ error: 'Could not load notifications.' }, { status: 500 });
  }
}
