import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { recordEditorialDecision, saveEditorialDecisionDraft } from '@/lib/data/editor';
import { getEditorApiUser } from '@/lib/server/editor-api';

export const runtime = 'nodejs';

const draftSchema = z.object({
  decision: z.enum(['ACCEPT', 'MINOR_REVISION', 'MAJOR_REVISION', 'REJECT']),
  letter: z.string().trim().max(20000),
});
const recordSchema = z.object({
  decision: z.enum(['ACCEPT', 'MINOR_REVISION', 'MAJOR_REVISION', 'REJECT']),
  letter: z.string().trim().min(30).max(20000),
});

function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get('origin');
  return !origin || origin === request.nextUrl.origin;
}

export async function PATCH(request: NextRequest, context: RouteContext<'/api/editor/submissions/[id]/decision'>) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });
  const auth = await getEditorApiUser();
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) return NextResponse.json({ error: 'Submission not found.' }, { status: 404 });
  const parsed = draftSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Check the decision draft and try again.' }, { status: 400 });
  try {
    const result = await saveEditorialDecisionDraft({ ...parsed.data, submissionId: id, editorId: auth.userId });
    if (result === 'NOT_FOUND') return NextResponse.json({ error: 'Submission not found.' }, { status: 404 });
    if (result === 'STALE_STATUS') return NextResponse.json({ error: 'This manuscript is no longer waiting for an editorial decision.' }, { status: 409 });
    return NextResponse.json({ ok: true, savedAt: Date.now() }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Editorial decision draft save failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'Could not save the decision draft.' }, { status: 503 });
  }
}

export async function POST(request: NextRequest, context: RouteContext<'/api/editor/submissions/[id]/decision'>) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });
  const auth = await getEditorApiUser();
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) return NextResponse.json({ error: 'Submission not found.' }, { status: 404 });
  const parsed = recordSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Write a decision letter of at least 30 characters.' }, { status: 400 });
  try {
    const result = await recordEditorialDecision({ ...parsed.data, submissionId: id, editorId: auth.userId });
    if (result === 'NOT_FOUND') return NextResponse.json({ error: 'Submission not found.' }, { status: 404 });
    if (result === 'NO_REPORTS') return NextResponse.json({ error: 'At least one submitted reviewer report is required before recording a decision.' }, { status: 409 });
    if (result === 'ALREADY_DECIDED') return NextResponse.json({ error: 'A final decision has already been recorded for this manuscript.' }, { status: 409 });
    if (result === 'STALE_STATUS') return NextResponse.json({ error: 'This manuscript is no longer waiting for an editorial decision.' }, { status: 409 });
    return NextResponse.json({ ok: true, status: 'RECORDED' }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Editorial decision recording failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'Could not record the editorial decision.' }, { status: 503 });
  }
}
