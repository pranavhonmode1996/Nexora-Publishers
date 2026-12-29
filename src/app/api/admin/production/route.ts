import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { advanceProductionStage } from '@/lib/data/admin-production';
import { getAdminApiUser } from '@/lib/server/admin-api';

export const runtime = 'nodejs';

const schema = z.object({
  submissionId: z.string().min(1).max(128).regex(/^[A-Za-z0-9_-]+$/),
  expectedStage: z.enum(['COPYEDITING', 'TYPESETTING', 'AUTHOR_PROOF', 'READY_TO_PUBLISH']),
});

export async function PATCH(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (origin && origin !== request.nextUrl.origin) return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });
  const auth = await getAdminApiUser();
  if (!auth.ok) return auth.response;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Check the production stage and try again.' }, { status: 400 });
  try {
    const result = await advanceProductionStage({ ...parsed.data, adminId: auth.userId });
    if (result.result === 'NOT_FOUND') return NextResponse.json({ error: 'Accepted manuscript not found.' }, { status: 404 });
    if (result.result === 'ASSIGNED_TO_ISSUE') return NextResponse.json({ error: 'This article is assigned to a publication issue. Publish it from Issues & Publication.' }, { status: 409 });
    if (result.result === 'CONFLICT') return NextResponse.json({ error: 'This manuscript changed. Refresh the production list and try again.' }, { status: 409 });
    return NextResponse.json({ ok: true, stage: result.stage }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Admin production update failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'Could not update the production stage.' }, { status: 503 });
  }
}
