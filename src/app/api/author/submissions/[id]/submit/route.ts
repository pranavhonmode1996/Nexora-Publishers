import { NextResponse } from 'next/server';
import { submitAuthorDraft } from '@/lib/data/author';
import { getAuthorApiUser } from '@/lib/server/author-api';

export const runtime = 'nodejs';

export async function POST(_request: Request, context: RouteContext<'/api/author/submissions/[id]/submit'>) {
  const auth = await getAuthorApiUser();
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) return NextResponse.json({ error: 'Submission not found.' }, { status: 404 });
  try {
    const item = await submitAuthorDraft(auth.userId, id);
    if (!item) return NextResponse.json({ error: 'Only an existing draft can be submitted.' }, { status: 403 });
    return NextResponse.json({ item });
  } catch (error) {
    const validationMessages = [
      'A title, abstract, and manuscript file are required to submit.',
      'Keep the abstract within 250 words before continuing.',
      'Confirm each submission requirement before continuing.',
    ];
    const message = error instanceof Error && validationMessages.includes(error.message) ? error.message : 'Could not submit this manuscript.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
