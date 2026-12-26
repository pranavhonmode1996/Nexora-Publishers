'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AuthorPortalShell } from '@/components/author-portal/AuthorPortalShell';
import type { AuthorManuscript, ManuscriptStatus, SortOption } from '@/lib/data/author';
import './AuthorSubmissions.scss';

type Item = AuthorManuscript & { updatedLabel: string };
type Props = { items: Item[]; total: number; totalPages: number; page: number; pageSize: number; status: ManuscriptStatus | 'ALL'; search: string; sort: SortOption; userName: string; userAvatar: string };

const statuses: Array<ManuscriptStatus | 'ALL'> = ['ALL', 'DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'REVISION_REQUESTED', 'ACCEPTED', 'REJECTED', 'PUBLISHED', 'WITHDRAWN'];
const statusLabels: Record<ManuscriptStatus | 'ALL', string> = {
  ALL: 'All statuses', DRAFT: 'Draft', SUBMITTED: 'Submitted', UNDER_REVIEW: 'Under review', REVISION_REQUESTED: 'Revision needed',
  ACCEPTED: 'Accepted', REJECTED: 'Rejected', PUBLISHED: 'Published', WITHDRAWN: 'Withdrawn',
};

function buildQuery(values: { q?: string; status?: string; sort?: string; page?: number }) {
  const query = new URLSearchParams();
  if (values.q) query.set('q', values.q);
  if (values.status && values.status !== 'ALL') query.set('status', values.status);
  if (values.sort && values.sort !== 'updatedAt_desc') query.set('sort', values.sort);
  if (values.page && values.page > 1) query.set('page', String(values.page));
  return query.size ? `?${query.toString()}` : '';
}

export function AuthorSubmissions({ items, total, totalPages, page, pageSize, status, search, sort, userName, userAvatar }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState(search);
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');

  useEffect(() => { setQuery(search); }, [search]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (query.trim() !== search) router.replace(`${pathname}${buildQuery({ q: query.trim(), status, sort, page: 1 })}`);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [query, search, status, sort, pathname, router]);

  const pageHref = (nextPage: number) => `${pathname}${buildQuery({ q: search, status, sort, page: nextPage })}`;
  const visiblePages = useMemo(() => Array.from({ length: Math.min(totalPages, 5) }, (_, index) => {
    const start = Math.max(1, Math.min(page - 2, totalPages - 4));
    return start + index;
  }).filter((value) => value <= totalPages), [page, totalPages]);

  const performAction = async (item: Item, action: 'delete' | 'withdraw') => {
    const verb = action === 'delete' ? 'delete this draft' : 'withdraw this submission';
    if (!window.confirm(`Are you sure you want to ${verb}?`)) return;
    setBusyId(item.id);
    setNotice('');
    try {
      const response = await fetch(action === 'delete'
        ? `/api/author/submissions/${encodeURIComponent(item.id)}`
        : `/api/author/submissions/${encodeURIComponent(item.id)}/withdraw`, {
        method: action === 'delete' ? 'DELETE' : 'POST',
        headers: action === 'withdraw' ? { 'content-type': 'application/json' } : undefined,
        body: action === 'withdraw' ? JSON.stringify({ note: 'Withdrawn by author.' }) : undefined,
      });
      const result = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(result?.error || 'That action could not be completed.');
      setNotice(action === 'delete' ? 'Draft deleted.' : 'Submission withdrawn.');
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'That action could not be completed.');
    } finally {
      setBusyId('');
    }
  };

  return <AuthorPortalShell active="submissions" currentPage="My Submissions" userName={userName} userAvatar={userAvatar}>
    <div className="author-submissions">
      <header className="author-submissions__heading"><div><p className="eyebrow">AUTHOR WORKSPACE</p><h1>My Submissions</h1><p>Search and manage your manuscripts.</p></div><Link href="/dashboard/author/new-submission" className="author-submissions__primary">＋ New Submission</Link></header>
      <section className="author-submissions__panel" aria-label="Submission filters and results">
        <div className="author-submissions__filters"><label><span className="visually-hidden">Search manuscripts</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search title or manuscript number" /></label><label><span className="visually-hidden">Filter by status</span><select value={status} onChange={(event) => router.push(`${pathname}${buildQuery({ q: search, status: event.target.value, sort, page: 1 })}`)}>{statuses.map((value) => <option key={value} value={value}>{statusLabels[value]}</option>)}</select></label><label><span className="visually-hidden">Sort submissions</span><select value={sort} onChange={(event) => router.push(`${pathname}${buildQuery({ q: search, status, sort: event.target.value, page: 1 })}`)}><option value="updatedAt_desc">Recently updated</option><option value="updatedAt_asc">Least recently updated</option><option value="submittedAt_desc">Recently submitted</option><option value="submittedAt_asc">Oldest submitted</option><option value="title_asc">Title A–Z</option><option value="title_desc">Title Z–A</option></select></label></div>
        <div className="author-submissions__table-wrap"><table><caption className="visually-hidden">Your manuscripts and available actions</caption><thead><tr><th scope="col">Manuscript</th><th scope="col">Journal</th><th scope="col">Status</th><th scope="col">Last updated</th><th scope="col">Actions</th></tr></thead><tbody>{items.length ? items.map((item) => <tr key={item.id}><th scope="row"><Link href={`/dashboard/author/submissions/${encodeURIComponent(item.id)}`}>{item.title || 'Untitled manuscript'}</Link><small>{item.manuscriptNumber}</small></th><td>{item.journalName}</td><td><span className={`author-submissions__status author-submissions__status--${item.status.toLowerCase().replaceAll('_', '-')}`}>{statusLabels[item.status]}</span></td><td>{item.updatedLabel}</td><td><div className="author-submissions__actions"><Link href={`/dashboard/author/submissions/${encodeURIComponent(item.id)}`}>View</Link>{item.status === 'DRAFT' && <><Link href={`/dashboard/author/new-submission?draft=${encodeURIComponent(item.id)}`}>Edit</Link><button type="button" disabled={busyId === item.id} onClick={() => void performAction(item, 'delete')}>Delete</button></>}{['SUBMITTED', 'UNDER_REVIEW'].includes(item.status) && <button type="button" disabled={busyId === item.id} onClick={() => void performAction(item, 'withdraw')}>Withdraw</button>}</div></td></tr>) : <tr><td colSpan={5}><div className="author-submissions__empty"><strong>No submissions found</strong><span>Try another search or create a new manuscript.</span><Link href="/dashboard/author/new-submission">Start a submission →</Link></div></td></tr>}</tbody></table></div>
        {notice && <p className="author-submissions__notice" role="status">{notice}</p>}
        <footer className="author-submissions__pagination"><span>{total} submission{total === 1 ? '' : 's'} · {pageSize} per page</span><nav aria-label="Submission pages"><Link aria-disabled={page <= 1} href={pageHref(Math.max(1, page - 1))}>Previous</Link>{visiblePages.map((pageNumber) => <Link key={pageNumber} href={pageHref(pageNumber)} aria-current={pageNumber === page ? 'page' : undefined}>{pageNumber}</Link>)}<Link aria-disabled={page >= totalPages} href={pageHref(Math.min(totalPages, page + 1))}>Next</Link></nav></footer>
      </section>
    </div>
  </AuthorPortalShell>;
}
