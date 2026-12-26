import { NextResponse, type NextRequest } from 'next/server';
import { listAdminUsers } from '@/lib/data/admin-users';
import { getAdminApiUser } from '@/lib/server/admin-api';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const auth = await getAdminApiUser();
  if (!auth.ok) return auth.response;

  const pageToken = request.nextUrl.searchParams.get('pageToken') || undefined;
  if (pageToken && pageToken.length > 2048) return NextResponse.json({ error: 'Invalid pagination token.' }, { status: 400 });
  try {
    const page = await listAdminUsers(pageToken);
    return NextResponse.json(page, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Admin user list failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'Could not load Firebase users.' }, { status: 503 });
  }
}
