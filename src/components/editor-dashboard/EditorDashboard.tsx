'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AuthorPortalShell } from '@/components/author-portal/AuthorPortalShell';
import './EditorDashboard.scss';

type PipelineItem = { id: string; title: string; author: string; age: string; journal: string; section: string; href: string };
const columns: { id: string; title: string; count: number; items: PipelineItem[] }[] = [
  { id: 'unassigned', title: 'Unassigned', count: 2, items: [{ id: '812', title: 'ctDNA in Stage II', author: 'Rostova', age: '1d', journal: 'J. Cancer Research', section: 'Oncology', href: '/dashboard/editor/triage/SCH-2026-812' }] },
  { id: 'review', title: 'Under Review', count: 3, items: [{ id: '815', title: 'Phase II Adaptive', author: 'Vance', age: '9d', journal: 'Cardiovascular Horizons', section: 'Cardiology', href: '/dashboard/editor/decisions/SCH-2026-815' }] },
  { id: 'revision', title: 'Revisions', count: 1, items: [{ id: '803', title: 'CAR-T Solid Tumor', author: 'Nair', age: '14d', journal: 'J. Cancer Research', section: 'Oncology', href: '/dashboard/editor/decisions/SCH-2026-803' }] },
  { id: 'decision', title: 'Decision Pending', count: 2, items: [{ id: '818', title: 'Methylation Panel', author: 'Lindqvist', age: '12d', journal: 'J. Cancer Research', section: 'Oncology', href: '/dashboard/editor/decisions/SCH-2026-818' }] },
  { id: 'accepted', title: 'Accepted', count: 2, items: [{ id: '790', title: 'Edge Neuromorphic', author: 'Takahashi', age: '19d', journal: 'Cardiovascular Horizons', section: 'Neuroscience', href: '/dashboard/editor/decisions/SCH-2026-790' }] },
];

export function EditorDashboard() {
  const [journalFilter, setJournalFilter] = useState('All Journals');
  const [sectionFilter, setSectionFilter] = useState('All Sections');
  const filteredColumns = useMemo(() => columns.map(column => ({ ...column, items: column.items.filter(item => (journalFilter === 'All Journals' || item.journal === journalFilter) && (sectionFilter === 'All Sections' || item.section === sectionFilter)) })), [journalFilter, sectionFilter]);

  return <AuthorPortalShell variant="editor" active="dashboard" currentPage="Editorial Pipeline" journalFilter={journalFilter} sectionFilter={sectionFilter} onJournalFilterChange={setJournalFilter} onSectionFilterChange={setSectionFilter}>
    <div className="editor-dashboard">
      <h1>Editorial Pipeline</h1>
      <section className="editor-stats" aria-label="Editorial pipeline summary"><article><span>New</span><strong>8</strong></article><article><span>In review</span><strong>24</strong></article><article><span>Awaiting decision</span><strong className="editor-stat-warning">5</strong></article><article><span>Overdue</span><strong className="editor-stat-danger">2</strong></article></section>
      <div className="editor-dashboard-layout"><section className="editor-pipeline" id="submissions" aria-label="Submission stages">{filteredColumns.map(column => <section className="editor-pipeline-column" key={column.id} aria-labelledby={`pipeline-${column.id}`}><h2 id={`pipeline-${column.id}`}>{column.title} <span>({column.count})</span></h2>{column.items.length ? column.items.map(item => <Link className="editor-pipeline-card" key={item.id} href={item.href}><strong>{item.title}</strong><span>{item.author} · {item.age}</span><small>{item.journal}</small></Link>) : <p className="editor-empty-column">No matching items</p>}</section>)}</section>
        <aside className="editor-attention" aria-labelledby="editor-attention-title"><h2 id="editor-attention-title">Needs your attention</h2><Link href="/dashboard/editor/triage/SCH-2026-812"><span>• #SCH-812: 2nd reviewer overdue by 2 days</span><strong>Review assignment →</strong></Link><Link href="/dashboard/editor/decisions/SCH-2026-815"><span>• #SCH-815: Both reviews complete, ready for decision</span><strong>Make decision →</strong></Link></aside></div>
    </div>
  </AuthorPortalShell>;
}
