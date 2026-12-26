import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getAuthorSubmissions, isManuscriptStatus, isSortOption, saveAuthorDraft, type SaveAuthorDraftInput } from '@/lib/data/author';
import { getAuthorApiUser } from '@/lib/server/author-api';

export const runtime = 'nodejs';

const querySchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
  status: z.string().default('ALL').refine((value) => value === 'ALL' || isManuscriptStatus(value), 'Invalid status.'),
  search: z.string().trim().max(120).default(''),
  sort: z.string().default('updatedAt_desc').refine(isSortOption, 'Invalid sort option.'),
});

const draftSchema = z.object({
  draftId: z.string().min(1).max(128).optional(),
  journalName: z.string().trim().min(1).max(160),
  articleType: z.string().trim().min(1).max(80),
  membershipId: z.string().trim().max(100).default(''),
  language: z.string().trim().min(1).max(80),
  requirements: z.array(z.boolean()).length(3),
  title: z.string().trim().max(300).default(''),
  abstract: z.string().trim().max(5000).default(''),
  keywords: z.array(z.string().trim().min(1).max(60)).max(30),
  authors: z.array(z.string().trim().min(1).max(120)).min(1).max(30),
});

export async function GET(request: NextRequest) {
  const auth = await getAuthorApiUser();
  if (!auth.ok) return auth.response;
  const { userId } = auth;

  const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams.entries()));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid submission query.', fieldErrors: parsed.error.flatten().fieldErrors }, { status: 400 });

  const result = await getAuthorSubmissions(userId, {
    ...parsed.data,
    status: parsed.data.status as 'ALL' | import('@/lib/data/author').ManuscriptStatus,
    sort: parsed.data.sort as import('@/lib/data/author').SortOption,
  });
  return NextResponse.json(result, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(request: NextRequest) {
  const auth = await getAuthorApiUser();
  if (!auth.ok) return auth.response;
  const parsed = draftSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Check the draft details and try again.', fieldErrors: parsed.error.flatten().fieldErrors }, { status: 400 });
  }
  try {
    const item = await saveAuthorDraft(auth.userId, parsed.data as SaveAuthorDraftInput);
    return NextResponse.json({ item }, { status: 201, headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    const message = error instanceof Error && error.message === 'Choose an available journal.'
      ? error.message
      : 'Could not save this draft.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
