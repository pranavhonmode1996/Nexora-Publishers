import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { respondToReviewInvitation } from '@/lib/data/editor';
import { getReviewerApiUser } from '@/lib/server/reviewer-api';

export const runtime = 'nodejs';

const responseSchema = z.object({ response: z.enum(['ACCEPTED', 'DECLINED']) });

export async function PATCH(request: NextRequest, context: RouteContext<'/api/reviewer/invitations/[id]'>) {
  const origin = request.headers.get('origin');
  if (origin && origin !== request.nextUrl.origin) return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });
  const auth = await getReviewerApiUser();
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) return NextResponse.json({ error: 'Invitation not found.' }, { status: 404 });
  const parsed = responseSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Choose accept or decline.' }, { status: 400 });
  try {
    const updated = await respondToReviewInvitation(auth.userId, id, parsed.data.response);
    if (!updated) return NextResponse.json({ error: 'This invitation is no longer pending.' }, { status: 409 });
    return NextResponse.json({ ok: true, response: parsed.data.response }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Review invitation response failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'Could not save your invitation response.' }, { status: 503 });
  }
}
