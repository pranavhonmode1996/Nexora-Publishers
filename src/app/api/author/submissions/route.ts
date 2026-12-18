import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getAuthorSubmissions, isManuscriptStatus, isSortOption } from '@/lib/data/author';
import { getAuthorApiUser } from '@/lib/server/author-api';

export const runtime = 'nodejs';

const querySchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
  status: z.string().default('ALL').refine((value) => value === 'ALL' || isManuscriptStatus(value), 'Invalid status.'),
  search: z.string().trim().max(120).default(''),
  sort: z.string().default('updatedAt_desc').refine(isSortOption, 'Invalid sort option.'),
});

export async function GET(request: NextRequest) {
  const { userId, response } = await getAuthorApiUser();
  if (!userId) return response;

  const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams.entries()));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid submission query.', fieldErrors: parsed.error.flatten().fieldErrors }, { status: 400 });

  const result = await getAuthorSubmissions(userId, {
    ...parsed.data,
    status: parsed.data.status as 'ALL' | import('@/lib/data/author').ManuscriptStatus,
    sort: parsed.data.sort as import('@/lib/data/author').SortOption,
  });
  return NextResponse.json(result, { headers: { 'Cache-Control': 'private, no-store' } });
}
