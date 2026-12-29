'use client';

import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type { AdminIssue, IssueCandidate } from '@/lib/data/admin-issues';
import './AdminIssueManager.scss';

const labels = { DRAFT: 'Draft', SCHEDULED: 'Scheduled', PUBLISHING: 'Publishing', PUBLISHED: 'Published' } as const;
type ActionBody = Record<string, unknown> & { action: string };

function dateLabel(value: number) {
  if (!value) return 'Not scheduled';
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(value);
}

export function AdminIssueManager({ initialIssues, initialCandidates }: { initialIssues: AdminIssue[]; initialCandidates: IssueCandidate[] }) {
  const [issues, setIssues] = useState(initialIssues);
  const [candidates, setCandidates] = useState(initialCandidates);
  const [selectedId, setSelectedId] = useState(initialIssues.find((issue) => issue.status === 'DRAFT')?.id ?? '');
  const [journalName, setJournalName] = useState('');
  const [volume, setVolume] = useState('');
  const [issueNumber, setIssueNumber] = useState('');
  const [title, setTitle] = useState('');
  const [scheduleValue, setScheduleValue] = useState('');
  const [candidateId, setCandidateId] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [isError, setIsError] = useState(false);
  const [confirmPublish, setConfirmPublish] = useState('');
  const selected = issues.find((item) => item.id === selectedId);
  const options = useMemo(() => candidates.filter((candidate) => candidate.journalName === selected?.journalName), [candidates, selected]);
  const assignedIds = useMemo(() => new Set(issues.flatMap((item) => item.articles.map((article) => article.id))), [issues]);

  const request = async (body: ActionBody) => {
    setBusy(true);
    setNotice('');
    try {
      const response = await fetch('/api/admin/issues', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(body) });
      const result = await response.json().catch(() => null) as { error?: string; issue?: AdminIssue; status?: string } | null;
      if (!response.ok) throw new Error(result?.error || 'Could not complete the issue action.');
      setIsError(false);
      return result;
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not complete the issue action.');
      setIsError(true);
      return null;
    } finally { setBusy(false); }
  };

  const createIssue = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = await request({ action: 'CREATE', journalName: journalName.trim(), volume: Number(volume), issue: Number(issueNumber), title: title.trim() });
    if (!result?.issue) return;
    setIssues((current) => [result.issue!, ...current]);
    setSelectedId(result.issue.id);
    setTitle('');
    setNotice('Draft issue created. Add ready articles, then schedule publication.');
  };

  const assign = async () => {
    if (!selected || !candidateId) return;
    const result = await request({ action: 'ASSIGN', issueId: selected.id, submissionId: candidateId });
    if (!result) return;
    const candidate = candidates.find((item) => item.id === candidateId);
    if (candidate) setIssues((current) => current.map((item) => item.id === selected.id ? { ...item, articles: [...item.articles, candidate] } : item));
    setCandidates((current) => current.filter((item) => item.id !== candidateId));
    setCandidateId('');
    setNotice('Article added to the draft issue.');
  };

  const schedule = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected || !scheduleValue) return;
    const result = await request({ action: 'SCHEDULE', issueId: selected.id, scheduledAt: new Date(scheduleValue).getTime() });
    if (!result) return;
    setIssues((current) => current.map((item) => item.id === selected.id ? { ...item, status: 'SCHEDULED', scheduledAt: new Date(scheduleValue).getTime() } : item));
    setNotice('Issue scheduled successfully.');
  };

  const publish = async (issue: AdminIssue) => {
    const result = await request({ action: 'PUBLISH', issueId: issue.id });
    if (!result) return;
    setIssues((current) => current.map((item) => item.id === issue.id ? { ...item, status: 'PUBLISHED', publishedAt: Date.now() } : item));
    setConfirmPublish('');
    setNotice(`Volume ${issue.volume}, Issue ${issue.issue} is published.`);
  };

  return <div className="admin-issue-manager">
    <section className="admin-issue-manager__create" aria-labelledby="create-issue-title">
      <div><span className="admin-issue-manager__eyebrow">PUBLICATION PLANNING</span><h2 id="create-issue-title">Create an issue</h2><p>Issue records and article assignments are saved in Firebase.</p></div>
      <form onSubmit={(event) => void createIssue(event)}>
        <label>Journal name<input value={journalName} onChange={(event) => setJournalName(event.target.value)} maxLength={160} required placeholder="Exact journal name" /></label>
        <label>Volume<input type="number" value={volume} onChange={(event) => setVolume(event.target.value)} min="1" max="999" required /></label>
        <label>Issue<input type="number" value={issueNumber} onChange={(event) => setIssueNumber(event.target.value)} min="1" max="99" required /></label>
        <label>Issue title<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} required placeholder="e.g. Winter research issue" /></label>
        <button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Create draft issue'}</button>
      </form>
    </section>

    {notice && <p className={`admin-issue-manager__notice${isError ? ' is-error' : ''}`} role={isError ? 'alert' : 'status'}>{notice}</p>}

    <section className="admin-issue-manager__workspace" aria-labelledby="issue-workspace-title">
      <aside className="admin-issue-manager__list"><h2 id="issue-workspace-title">Publication issues</h2>{issues.map((item) => <button type="button" key={item.id} className={selectedId === item.id ? 'is-selected' : ''} onClick={() => { setSelectedId(item.id); setConfirmPublish(''); }}><span><strong>Vol {item.volume}, Issue {item.issue}</strong><small>{item.journalName}</small></span><span className={`admin-issue-manager__status is-${item.status.toLowerCase()}`}>{labels[item.status]}</span></button>)}{!issues.length && <p>No issue records yet.</p>}</aside>
      {selected ? <article className="admin-issue-manager__detail">
        <header><div><span className="admin-issue-manager__eyebrow">{selected.journalName}</span><h2>{selected.title || `Volume ${selected.volume}, Issue ${selected.issue}`}</h2><p>Volume {selected.volume}, Issue {selected.issue} · {selected.articles.length} article{selected.articles.length === 1 ? '' : 's'}</p></div><span className={`admin-issue-manager__status is-${selected.status.toLowerCase()}`}>{labels[selected.status]}</span></header>
        {selected.articles.length ? <ol className="admin-issue-manager__articles">{selected.articles.map((article, index) => <li key={article.id}><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{article.title}</strong><small>{article.manuscriptNumber} · {article.authorName}</small></div></li>)}</ol> : <p className="admin-issue-manager__empty">No articles have been added to this issue.</p>}
        {selected.status === 'DRAFT' && <div className="admin-issue-manager__actions"><label>Add ready article<select value={candidateId} onChange={(event) => setCandidateId(event.target.value)}><option value="">Choose an article</option>{options.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.manuscriptNumber} · {candidate.title}</option>)}</select></label><button type="button" disabled={busy || !candidateId} onClick={() => void assign()}>Add article</button><form onSubmit={(event) => void schedule(event)}><label>Publication date<input type="datetime-local" value={scheduleValue} onChange={(event) => setScheduleValue(event.target.value)} required /></label><button type="submit" disabled={busy || !selected.articles.length}>Schedule issue</button></form></div>}
        {selected.status === 'SCHEDULED' && <div className="admin-issue-manager__publish"><p>Scheduled for {dateLabel(selected.scheduledAt)}.</p>{confirmPublish === selected.id ? <div role="group" aria-label="Confirm issue publication"><span>Publish this issue now? This updates the article records and notifies authors.</span><button type="button" disabled={busy} onClick={() => void publish(selected)}>{busy ? 'Publishing…' : 'Confirm publish'}</button><button type="button" className="is-quiet" onClick={() => setConfirmPublish('')}>Cancel</button></div> : <button type="button" disabled={busy || selected.scheduledAt > Date.now()} onClick={() => setConfirmPublish(selected.id)}>{selected.scheduledAt > Date.now() ? 'Publication date has not arrived' : 'Publish issue'}</button>}</div>}
        {selected.status === 'PUBLISHING' && <div className="admin-issue-manager__publish"><p>Publication is in progress. Retry to complete any remaining article updates.</p><button type="button" disabled={busy} onClick={() => void publish(selected)}>{busy ? 'Publishing…' : 'Resume publication'}</button></div>}
        {selected.status === 'PUBLISHED' && <p className="admin-issue-manager__published">Published {dateLabel(selected.publishedAt)}.</p>}
      </article> : <div className="admin-issue-manager__empty-state">Select or create an issue to manage its articles.</div>}
    </section>
    <p className="admin-issue-manager__footnote">Only same-journal articles marked Ready to publish can be assigned. Scheduled issues cannot be edited.</p>
  </div>;
}
