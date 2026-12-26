import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { changeAuthorSubmissionStatus } from '@/lib/data/author';
import { getAuthorApiUser } from '@/lib/server/author-api';

export const runtime = 'nodejs';

const idSchema = z.string().min(1).max(128).regex(/^[A-Za-z0-9_-]+$/);
const requestSchema = z.object({ note: z.string().trim().max(500).optional().default('Author requested withdrawal.') });

export async function POST(request: NextRequest, context: RouteContext<'/api/author/submissions/[id]/withdraw'>) {
  const auth = await getAuthorApiUser();
  if (!auth.ok) return auth.response;
  const { userId } = auth;
  const params = await context.params;
  const parsedId = idSchema.safeParse(params.id);
  if (!parsedId.success) return NextResponse.json({ error: 'Submission not found.' }, { status: 404 });
  const body = requestSchema.safeParse(await request.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: 'Invalid withdrawal request.', fieldErrors: body.error.flatten().fieldErrors }, { status: 400 });

  try {
    const item = await changeAuthorSubmissionStatus(
      userId,
      parsedId.data,
      ['SUBMITTED', 'UNDER_REVIEW'],
      'WITHDRAWN',
      body.data.note,
    );
    if (!item) return NextResponse.json({ error: 'Submission not found or cannot be withdrawn in its current status.' }, { status: 403 });
    return NextResponse.json({ ok: true, item });
  } catch {
    return NextResponse.json({ error: 'Could not withdraw this submission.' }, { status: 500 });
  }
}
