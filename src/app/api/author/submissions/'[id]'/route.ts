import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { deleteAuthorDraft } from '@/lib/data/author';
import { getAuthorApiUser } from '@/lib/server/author-api';

export const runtime = 'nodejs';

const idSchema = z.string().min(1).max(128).regex(/^[A-Za-z0-9_-]+$/);

export async function DELETE(_request: NextRequest, context: RouteContext<'/api/author/submissions/[id]'>) {
  const { userId, response } = await getAuthorApiUser();
  if (!userId) return response;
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
