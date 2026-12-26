'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AuthorPortalShell } from '@/components/author-portal/AuthorPortalShell';
import './EditorDashboard.scss';

type PipelineStatus = 'SUBMITTED' | 'UNDER_REVIEW' | 'REVISION_REQUESTED' | 'ACCEPTED' | 'REJECTED' | 'PUBLISHED' | 'WITHDRAWN';
type PipelineItem = {
  id: string;
  manuscriptNumber: string;
  title: string;
  author: string;
  age: string;
  journal: string;
  status: PipelineStatus;
  reviewReportCount: number;
};
type Props = { items: PipelineItem[] };

const columns = [
  { id: 'new', title: 'New submissions', status: 'SUBMITTED' as const },
  { id: 'review', title: 'Under review', status: 'UNDER_REVIEW' as const },
  { id: 'revision', title: 'Revisions requested', status: 'REVISION_REQUESTED' as const },
  { id: 'accepted', title: 'Accepted', status: 'ACCEPTED' as const },
  { id: 'rejected', title: 'Declined', status: 'REJECTED' as const },
];

export function EditorDashboard({ items }: Props) {
  const [journalFilter, setJournalFilter] = useState('All Journals');
  const journals = useMemo(() => [...new Set(items.map((item) => item.journal).filter(Boolean))].sort(), [items]);
  const filteredColumns = useMemo(() => columns.map((column) => ({
    ...column,
    items: items.filter((item) => item.status === column.status
      && (journalFilter === 'All Journals' || item.journal === journalFilter)),
  })), [items, journalFilter]);
  const attentionItems = items.filter((item) => ['SUBMITTED', 'REVISION_REQUESTED'].includes(item.status)).slice(0, 3);

  return <AuthorPortalShell variant="editor" active="dashboard" currentPage="Editorial Pipeline" journalFilter={journalFilter} journalOptions={journals} showSectionFilter={false} onJournalFilterChange={setJournalFilter}>
    <div className="editor-dashboard">
      <h1>Editorial Pipeline</h1>
      <section className="editor-stats" aria-label="Editorial pipeline summary"><article><span>New</span><strong>{items.filter((item) => item.status === 'SUBMITTED').length}</strong></article><article><span>In review</span><strong>{items.filter((item) => item.status === 'UNDER_REVIEW').length}</strong></article><article><span>Awaiting decision</span><strong className="editor-stat-warning">{items.filter((item) => item.status === 'UNDER_REVIEW' && item.reviewReportCount > 0).length}</strong></article><article><span>Accepted</span><strong>{items.filter((item) => item.status === 'ACCEPTED').length}</strong></article></section>
      <div className="editor-dashboard-layout"><section className="editor-pipeline" id="submissions" aria-label="Submission stages">{filteredColumns.map((column) => <section className="editor-pipeline-column" key={column.id} aria-labelledby={`pipeline-${column.id}`}><h2 id={`pipeline-${column.id}`}>{column.title} <span>({column.items.length})</span></h2>{column.items.length ? column.items.map((item) => <Link className="editor-pipeline-card" key={item.id} href={item.status === 'UNDER_REVIEW' && item.reviewReportCount > 0 ? `/dashboard/editor/decisions/${encodeURIComponent(item.id)}` : `/dashboard/editor/triage/${encodeURIComponent(item.id)}`}><strong>{item.title}</strong><span>{item.author} · {item.age}</span><small>{item.journal} · {item.manuscriptNumber}{item.status === 'UNDER_REVIEW' && item.reviewReportCount > 0 ? ` · ${item.reviewReportCount} report${item.reviewReportCount === 1 ? '' : 's'}` : ''}</small></Link>) : <p className="editor-empty-column">No matching submissions</p>}</section>)}</section>
        <aside className="editor-attention" aria-labelledby="editor-attention-title"><h2 id="editor-attention-title">Needs your attention</h2>{attentionItems.length ? attentionItems.map((item) => <Link key={item.id} href={`/dashboard/editor/triage/${encodeURIComponent(item.id)}`}><span>• #{item.manuscriptNumber}: {item.status === 'SUBMITTED' ? 'New submission' : 'Revision received'}</span><strong>Open triage →</strong></Link>) : <p className="editor-empty-column">Nothing needs attention right now.</p>}</aside></div>
      {items.length === 0 && <p className="editor-empty-column" role="status">No submitted manuscripts are in the editorial pipeline yet.</p>}
    </div>
  </AuthorPortalShell>;
}
