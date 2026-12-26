import { NextResponse } from 'next/server';
import { markAuthorNotificationRead } from '@/lib/data/author';
import { getAuthorApiUser } from '@/lib/server/author-api';

export const runtime = 'nodejs';

export async function PATCH(_request: Request, context: RouteContext<'/api/notifications/[id]/read'>) {
  const auth = await getAuthorApiUser();
  if (!auth.ok) return auth.response;
  const { userId } = auth;
  const { id } = await context.params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) return NextResponse.json({ error: 'Notification not found.' }, { status: 404 });
  const found = await markAuthorNotificationRead(userId, id);
  if (!found) return NextResponse.json({ error: 'Notification not found.' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
