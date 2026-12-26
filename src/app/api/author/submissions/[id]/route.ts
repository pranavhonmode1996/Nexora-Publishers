import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { deleteAuthorDraft, getAuthorSubmission } from '@/lib/data/author';
import { getAuthorApiUser } from '@/lib/server/author-api';

export const runtime = 'nodejs';

const idSchema = z.string().min(1).max(128).regex(/^[A-Za-z0-9_-]+$/);

export async function GET(_request: NextRequest, context: RouteContext<'/api/author/submissions/[id]'>) {
  const auth = await getAuthorApiUser();
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return NextResponse.json({ error: 'Submission not found.' }, { status: 404 });
  const item = await getAuthorSubmission(auth.userId, parsedId.data);
  if (!item) return NextResponse.json({ error: 'Submission not found.' }, { status: 404 });
  return NextResponse.json({ item }, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function DELETE(_request: NextRequest, context: RouteContext<'/api/author/submissions/[id]'>) {
  const auth = await getAuthorApiUser();
  if (!auth.ok) return auth.response;
  const { userId } = auth;
  const params = await context.params;
  const parsedId = idSchema.safeParse(params.id);
  if (!parsedId.success) return NextResponse.json({ error: 'Submission not found.' }, { status: 404 });

  try {
    const result = await deleteAuthorDraft(userId, parsedId.data);
    if (result === 'NOT_FOUND') return NextResponse.json({ error: 'Submission not found.' }, { status: 404 });
    if (result === 'FORBIDDEN') return NextResponse.json({ error: 'Only drafts can be deleted.' }, { status: 403 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Could not delete this draft.' }, { status: 500 });
  }
}
