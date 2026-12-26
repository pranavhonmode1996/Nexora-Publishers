import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { actOnEditorialSubmission } from '@/lib/data/editor';
import { getEditorApiUser } from '@/lib/server/editor-api';

export const runtime = 'nodejs';

const actionSchema = z.object({
  action: z.enum(['assign-reviewers', 'request-changes', 'desk-reject']),
  note: z.string().max(2000).optional(),
  reviewerIds: z.array(z.string().min(1).max(128)).max(5).optional(),
  dueAt: z.number().int().positive().optional(),
});

export async function POST(request: NextRequest, context: RouteContext<'/api/editor/submissions/[id]/action'>) {
  const origin = request.headers.get('origin');
  if (origin && origin !== request.nextUrl.origin) return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });
  const auth = await getEditorApiUser();
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) return NextResponse.json({ error: 'Submission not found.' }, { status: 404 });
  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Check the editorial action details.' }, { status: 400 });
  try {
    const result = await actOnEditorialSubmission({ ...parsed.data, submissionId: id, editorId: auth.userId });
    if (result.kind === 'NOT_FOUND') return NextResponse.json({ error: 'Submission not found.' }, { status: 404 });
    if (result.kind === 'STALE_STATUS') return NextResponse.json({ error: 'This submission changed. Refresh and try again.' }, { status: 409 });
    if (result.kind === 'INVALID_NOTE') return NextResponse.json({ error: 'Add at least 10 characters of explanation for this decision.' }, { status: 400 });
    if (result.kind === 'INVALID_REVIEWERS') return NextResponse.json({ error: 'Choose between one and five active reviewer accounts.' }, { status: 400 });
    if (result.kind === 'INVALID_DEADLINE') return NextResponse.json({ error: 'Choose a review deadline between one and 90 days from now.' }, { status: 400 });
    return NextResponse.json({ ok: true, status: result.status }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Editorial action failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'Could not save this editorial action.' }, { status: 503 });
  }
}
