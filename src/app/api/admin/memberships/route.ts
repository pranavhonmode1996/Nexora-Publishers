import { NextResponse } from 'next/server';
import { listAdminMembershipApplications } from '@/lib/data/admin-memberships';
import { getAdminApiUser } from '@/lib/server/admin-api';

export const runtime = 'nodejs';

export async function GET() {
  const auth = await getAdminApiUser();
  if (!auth.ok) return auth.response;
  try {
    const applications = await listAdminMembershipApplications();
    return NextResponse.json({ applications }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Admin membership applications list failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'Could not load membership applications.' }, { status: 503 });
  }
}
