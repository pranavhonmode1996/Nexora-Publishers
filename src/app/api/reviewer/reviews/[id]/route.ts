import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { saveReviewerDraft, submitReviewerReport } from '@/lib/data/reviewer';
import { getReviewerApiUser } from '@/lib/server/reviewer-api';

export const runtime = 'nodejs';

const reportFields = {
  scores: z.object({
    originality: z.number().int().min(1).max(5),
    methodology: z.number().int().min(1).max(5),
    clarity: z.number().int().min(1).max(5),
    significance: z.number().int().min(1).max(5),
  }),
  authorComments: z.string().trim().max(15000),
  editorComments: z.string().trim().max(15000),
  recommendation: z.enum(['ACCEPT', 'MINOR_REVISION', 'MAJOR_REVISION', 'REJECT']),
  noConflict: z.boolean(),
};
const draftSchema = z.object(reportFields);
const submitSchema = z.object({ ...reportFields, authorComments: z.string().trim().min(10).max(15000), noConflict: z.literal(true) });

function sameOrigin(request: NextRequest) {
  const origin = request.headers.get('origin');
  return !origin || origin === request.nextUrl.origin;
}

export async function PATCH(request: NextRequest, context: RouteContext<'/api/reviewer/reviews/[id]'>) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });
  const auth = await getReviewerApiUser();
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) return NextResponse.json({ error: 'Assigned review not found.' }, { status: 404 });
  const parsed = draftSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Check the review draft fields and try again.' }, { status: 400 });
  try {
    const result = await saveReviewerDraft(auth.userId, id, parsed.data);
    if (result === 'NOT_FOUND') return NextResponse.json({ error: 'This review is not assigned to your account.' }, { status: 404 });
    if (result === 'SUBMITTED') return NextResponse.json({ error: 'This review has already been submitted.' }, { status: 409 });
    return NextResponse.json({ ok: true, savedAt: Date.now() }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Reviewer draft save failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'Could not save the review draft.' }, { status: 503 });
  }
}

export async function POST(request: NextRequest, context: RouteContext<'/api/reviewer/reviews/[id]'>) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });
  const auth = await getReviewerApiUser();
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) return NextResponse.json({ error: 'Assigned review not found.' }, { status: 404 });
  const parsed = submitSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Add meaningful comments for the author and confirm the conflict declaration before submitting.' }, { status: 400 });
  try {
    const result = await submitReviewerReport(auth.userId, id, parsed.data);
    if (result === 'NOT_FOUND') return NextResponse.json({ error: 'This review is not assigned to your account.' }, { status: 404 });
    return NextResponse.json({ ok: true, status: 'SUBMITTED' }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Reviewer report submission failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'Could not submit the review report.' }, { status: 503 });
  }
}
