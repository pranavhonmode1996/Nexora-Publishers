import { NextResponse } from 'next/server';
import { getReviewerInvitations } from '@/lib/data/editor';
import { getReviewerApiUser } from '@/lib/server/reviewer-api';

export const runtime = 'nodejs';

export async function GET() {
  const auth = await getReviewerApiUser();
  if (!auth.ok) return auth.response;
  try {
    const invitations = await getReviewerInvitations(auth.userId);
    return NextResponse.json({ invitations }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Reviewer invitations could not be loaded:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'Could not load review invitations.' }, { status: 503 });
  }
}
