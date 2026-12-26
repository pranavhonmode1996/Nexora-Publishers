'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthorPortalShell } from '@/components/author-portal/AuthorPortalShell';
import type { EditorialFile, EditorialSubmission, EligibleReviewer } from '@/lib/data/editor';
import './SubmissionTriage.scss';

type Props = { submission: EditorialSubmission; reviewers: EligibleReviewer[]; initialDeadline: string };

function formatDate(timestamp: number) {
  if (!timestamp) return '—';
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', dateStyle: 'medium' }).format(timestamp);
}

export function SubmissionTriage({ submission, reviewers, initialDeadline }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [deadline, setDeadline] = useState(initialDeadline);
  const [note, setNote] = useState('');
  const [notice, setNotice] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const matches = useMemo(() => reviewers.filter((reviewer) => `${reviewer.name} ${reviewer.email} ${reviewer.expertise.join(' ')}`.toLowerCase().includes(query.trim().toLowerCase())), [query, reviewers]);

  function toggleReviewer(id: string) {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length < 5 ? [...current, id] : current);
  }

  async function submitAction(action: 'assign-reviewers' | 'request-changes' | 'desk-reject') {
    if (action !== 'assign-reviewers' && note.trim().length < 10) {
      setNotice('Add at least 10 characters explaining this decision.');
      return;
    }
    if (action === 'assign-reviewers' && selected.length === 0) {
      setNotice('Select at least one reviewer before sending invitations.');
      return;
    }
    setBusyAction(action);
    setNotice('');
    try {
      const response = await fetch(`/api/editor/submissions/${encodeURIComponent(submission.id)}/action`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          note: note.trim(),
          reviewerIds: selected,
          dueAt: action === 'assign-reviewers' ? new Date(`${deadline}T23:59:59`).getTime() : undefined,
        }),
      });
      const payload = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(payload?.error || 'Could not save the editorial action.');
      const message = action === 'assign-reviewers'
        ? `Review invitations sent to ${selected.length} reviewer${selected.length === 1 ? '' : 's'}.`
        : action === 'request-changes' ? 'Revision request saved and the author has been notified.' : 'Desk rejection saved and the author has been notified.';
      setNotice(message);
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not save the editorial action.');
    } finally {
      setBusyAction('');
    }
  }

  return <AuthorPortalShell variant="editor" active="submissions" currentPage="Submission Triage" showSectionFilter={false}>
    <div className="submission-triage">
      <div className="submission-triage__header"><div><p className="submission-triage__eyebrow">EDITORIAL WORKSPACE <span>{submission.manuscriptNumber}</span></p><h1>Submission Triage</h1></div><a href="/dashboard/editor" className="submission-triage__back">← Editorial pipeline</a></div>
      {notice && <p className="submission-triage__notice" role="status">{notice}</p>}
      <div className="submission-triage__top-grid">
        <section className="submission-triage__card submission-triage__manuscript" aria-labelledby="triage-manuscript-title">
          <div className="submission-triage__manuscript-heading"><div><span className="submission-triage__label">MANUSCRIPT · {submission.status.replaceAll('_', ' ')}</span><h2 id="triage-manuscript-title">{submission.title}</h2></div></div>
          <p>{submission.abstract || 'No abstract was provided.'}</p>
          <dl className="submission-triage__metadata"><div><dt>Submitting author</dt><dd>{submission.authorName}{submission.authorEmail ? ` · ${submission.authorEmail}` : ''}</dd></div><div><dt>Journal</dt><dd>{submission.journalName}</dd></div><div><dt>Article type</dt><dd>{submission.articleType}</dd></div><div><dt>Submitted</dt><dd>{formatDate(submission.submittedAt)}</dd></div></dl>
          {submission.authors.length > 0 && <p className="submission-triage__authors"><strong>Authors:</strong> {submission.authors.join(', ')}</p>}
          <div className="submission-triage__files" aria-label="Manuscript files">{submission.files.length ? submission.files.map((file: EditorialFile) => <a key={file.id} href={`/api/editor/submissions/${encodeURIComponent(submission.id)}/files/${encodeURIComponent(file.id)}`}>▤ <span>{file.fileName}</span><small>{(file.fileSize / 1024 / 1024).toFixed(2)} MB · {file.fileType}</small></a>) : <span>No manuscript files recorded.</span>}</div>
        </section>
        <aside className="submission-triage__card submission-triage__actions" aria-labelledby="triage-actions-title"><span className="submission-triage__label">EDITORIAL DECISION</span><h2 id="triage-actions-title">Choose the next step</h2><p>Actions are saved to Firebase and recorded in the manuscript history.</p><label className="submission-triage__note-label" htmlFor="editor-note">Message for the author</label><textarea id="editor-note" rows={5} maxLength={2000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Explain the decision and the next steps for the author." /><button onClick={() => void submitAction('request-changes')} type="button" disabled={Boolean(busyAction) || submission.status !== 'SUBMITTED'}>{busyAction === 'request-changes' ? 'Saving…' : 'Request revisions'}</button><button className="submission-triage__reject" onClick={() => void submitAction('desk-reject')} type="button" disabled={Boolean(busyAction) || submission.status !== 'SUBMITTED'}>{busyAction === 'desk-reject' ? 'Saving…' : 'Desk reject'}</button></aside>
      </div>
      <section className="submission-triage__card submission-triage__reviewers" aria-labelledby="reviewer-heading">
        <div className="submission-triage__reviewer-header"><div><span className="submission-triage__label">REVIEWER INVITATIONS</span><h2 id="reviewer-heading">Assign reviewers</h2><p>Select one to five reviewer accounts and set a response deadline.</p></div><div className="submission-triage__reviewer-controls"><label><span className="visually-hidden">Search reviewer name or expertise</span><input type="search" placeholder="Search reviewers…" value={query} onChange={(event) => setQuery(event.target.value)} /></label><label>Review deadline<input type="date" value={deadline} onChange={(event) => setDeadline(event.target.value)} /></label></div></div>
        <div className="submission-triage__table-wrap"><table><thead><tr><th scope="col">Reviewer</th><th scope="col">Expertise</th><th scope="col">Active reviews</th><th scope="col">Action</th></tr></thead><tbody>{matches.map((reviewer) => <tr key={reviewer.id}><th scope="row">{reviewer.name}{reviewer.email && <small className="submission-triage__reviewer-email">{reviewer.email}</small>}</th><td>{reviewer.expertise.length ? reviewer.expertise.join(', ') : 'Not specified'}</td><td>{reviewer.activeLoad}</td><td><button type="button" aria-pressed={selected.includes(reviewer.id)} onClick={() => toggleReviewer(reviewer.id)} disabled={submission.status !== 'SUBMITTED' && submission.status !== 'UNDER_REVIEW'}>{selected.includes(reviewer.id) ? 'Selected ✓' : 'Select reviewer'}</button></td></tr>)}</tbody></table>{matches.length === 0 && <p className="submission-triage__empty">No reviewer accounts match that search.</p>}</div>
        <div className="submission-triage__footer"><span>{selected.length} of 5 reviewers selected</span><button className="submission-triage__primary" type="button" disabled={Boolean(busyAction) || selected.length === 0 || !deadline || (submission.status !== 'SUBMITTED' && submission.status !== 'UNDER_REVIEW')} onClick={() => void submitAction('assign-reviewers')}>{busyAction === 'assign-reviewers' ? 'Sending…' : 'Send review invitations'}</button></div>
        <p className="submission-triage__preview-note">Reviewer invitations and author status updates are stored in Firebase. Reviewers can respond from their dashboard.</p>
      </section>
    </div>
  </AuthorPortalShell>;
}
