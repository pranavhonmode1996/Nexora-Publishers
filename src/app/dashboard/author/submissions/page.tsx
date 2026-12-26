import type { Metadata } from 'next';
import { AuthorSubmissions } from '@/components/author-submissions/AuthorSubmissions';
import { formatRelativeTime, getAuthorProfile, getAuthorSubmissions, isManuscriptStatus, isSortOption } from '@/lib/data/author';
import { requireRole } from '@/lib/firebase/session';

export const metadata: Metadata = { title: 'My Submissions — Scholara', description: 'Search and manage your Scholara manuscripts.' };

type SearchParams = Promise<{ q?: string | string[]; status?: string | string[]; sort?: string | string[]; page?: string | string[] }>;

function single(value: string | string[] | undefined) { return Array.isArray(value) ? value[0] : value; }

export default async function AuthorSubmissionsPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await requireRole('AUTHOR');
  const params = await searchParams;
  const requestedStatus = single(params.status) || 'ALL';
  const requestedSort = single(params.sort) || 'updatedAt_desc';
  const rawPage = Number(single(params.page) || 1);
  const page = Number.isInteger(rawPage) ? Math.max(1, Math.min(100_000, rawPage)) : 1;
  const status = requestedStatus === 'ALL' || isManuscriptStatus(requestedStatus) ? requestedStatus : 'ALL';
  const sort = isSortOption(requestedSort) ? requestedSort : 'updatedAt_desc';
  const search = (single(params.q) || '').slice(0, 120);
  const userId = session.uid;
  const [result, profile] = await Promise.all([
    getAuthorSubmissions(userId, { page, pageSize: 10, status, search, sort }),
    getAuthorProfile(userId),
  ]);
  return <AuthorSubmissions
    items={result.items.map((item) => ({ ...item, updatedLabel: formatRelativeTime(item.updatedAt) }))}
    total={result.total}
    totalPages={result.totalPages}
    page={result.page}
    pageSize={result.pageSize}
    status={status}
    search={search}
    sort={sort}
    userName={profile.name || session.name || session.email || 'Author'}
    userAvatar={profile.avatarUrl || session.picture || ''}
  />;
}
