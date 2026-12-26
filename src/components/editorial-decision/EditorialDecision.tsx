'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthorPortalShell } from '@/components/author-portal/AuthorPortalShell';
import type { EditorialDecisionData, EditorialRecommendation } from '@/lib/data/editor';
import './EditorialDecision.scss';

const options: { value: EditorialRecommendation; label: string; help: string }[] = [
  { value: 'ACCEPT', label: 'Accept', help: 'Accept the manuscript for publication.' },
  { value: 'MINOR_REVISION', label: 'Minor revision', help: 'Invite a focused revision before a final decision.' },
  { value: 'MAJOR_REVISION', label: 'Major revision', help: 'Request substantial changes and another editorial assessment.' },
  { value: 'REJECT', label: 'Reject', help: 'Decline the manuscript and close its current review.' },
];

function formatDate(timestamp: number) {
  if (!timestamp) return '—';
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', dateStyle: 'medium' }).format(timestamp);
}

export function EditorialDecision({ data }: { data: EditorialDecisionData }) {
  const router = useRouter();
  const [decision, setDecision] = useState<EditorialRecommendation>(data.decision?.decision ?? data.draft?.decision ?? 'MINOR_REVISION');
  const [letter, setLetter] = useState(data.decision?.letter ?? data.draft?.letter ?? `Dear ${data.submission.authorName},\n\nThank you for submitting your manuscript to ${data.submission.journalName}. After considering the reviewer reports, our decision is [decision].\n\nPlease see the comments and next steps below.`);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState<'draft' | 'record' | ''>('');
  const [finalized, setFinalized] = useState(Boolean(data.decision));

  async function saveDraft() {
    setBusy('draft');
    setNotice('');
    try {
      const response = await fetch(`/api/editor/submissions/${encodeURIComponent(data.submission.id)}/decision`, {
        method: 'PATCH', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, letter }),
      });
      const payload = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(payload?.error || 'Could not save the decision draft.');
      setNotice('Decision draft saved to Firebase.');
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not save the decision draft.');
    } finally {
      setBusy('');
    }
  }

  async function recordDecision() {
    if (letter.trim().length < 30) {
      setNotice('Write a decision letter of at least 30 characters.');
      return;
    }
    setBusy('record');
    setNotice('');
    try {
      const response = await fetch(`/api/editor/submissions/${encodeURIComponent(data.submission.id)}/decision`, {
        method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, letter }),
      });
      const payload = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(payload?.error || 'Could not record the editorial decision.');
      setFinalized(true);
      setNotice('Editorial decision recorded and the author has been notified.');
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not record the editorial decision.');
    } finally {
      setBusy('');
    }
  }

  const selectedOption = options.find((option) => option.value === decision) ?? options[1];
  const disabled = finalized || Boolean(busy);
  return <AuthorPortalShell variant="editor" active="submissions" currentPage="Editorial Decision" showSectionFilter={false}><div className="editorial-decision">
    <header className="editorial-decision__header"><div><span>EDITORIAL WORKSPACE · {data.submission.manuscriptNumber}</span><h1>Editorial decision</h1><p>Review submitted reports and record a decision for the author.</p></div><a href="/dashboard/editor">← Editorial pipeline</a></header>
    {notice && <p className="editorial-decision__notice" role="status">{notice}</p>}
    <section className="editorial-decision__manuscript"><span>MANUSCRIPT · {data.submission.status.replaceAll('_', ' ')}</span><h2>{data.submission.title}</h2><p>{data.submission.authorName} <i aria-hidden="true">·</i> {data.submission.journalName} <i aria-hidden="true">·</i> {data.submission.articleType}</p></section>
    <section className="editorial-decision__reports" aria-labelledby="review-reports-title"><div className="editorial-decision__section-heading"><h2 id="review-reports-title">Submitted reviewer reports</h2><span>{data.reports.length} report{data.reports.length === 1 ? '' : 's'}</span></div>{data.reports.length ? data.reports.map((review) => <article className="editorial-decision__review" key={review.id}><div className="editorial-decision__review-head"><h3>{review.reviewerName}</h3><span className={review.recommendation === 'ACCEPT' ? 'is-accept' : ''}>{options.find((option) => option.value === review.recommendation)?.label}</span></div><p className="editorial-decision__scores">Originality {review.scores.originality}/5 · Methodology {review.scores.methodology}/5 · Clarity {review.scores.clarity}/5 · Significance {review.scores.significance}/5</p><section><h4>Comments to the author</h4><p>{review.authorComments}</p></section>{review.editorComments && <section className="editorial-decision__confidential"><h4>Confidential comments for the editor</h4><p>{review.editorComments}</p></section>}<small>Submitted {formatDate(review.submittedAt)}</small></article>) : <p className="editorial-decision__empty" role="status">No reviewer reports have been submitted yet. A final decision can be recorded after at least one report is available.</p>}</section>
    <section className="editorial-decision__compose" aria-label="Prepare final decision"><div className="editorial-decision__decision"><label htmlFor="decision-select">Select decision</label><select id="decision-select" value={decision} disabled={disabled} onChange={(event) => setDecision(event.target.value as EditorialRecommendation)}>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select><p>{selectedOption.help}</p></div><div className="editorial-decision__letter"><label htmlFor="decision-letter">Decision letter to author</label><textarea id="decision-letter" value={letter} disabled={disabled} onChange={(event) => setLetter(event.target.value)} rows={9} maxLength={20000} /><small>The author will see this letter in their submission details. Reviewer-only comments stay confidential.</small></div></section>
    {data.decision && <p className="editorial-decision__final-state">Final decision: {options.find((option) => option.value === data.decision?.decision)?.label} · recorded {formatDate(data.decision.decidedAt)}</p>}
    <footer className="editorial-decision__footer"><span>{finalized ? 'This final decision is read-only.' : data.draft ? `Draft saved ${formatDate(data.draft.updatedAt)}.` : 'Save a draft or record the final decision.'}</span><div><button type="button" disabled={disabled} onClick={() => void saveDraft()}>{busy === 'draft' ? 'Saving…' : 'Save as draft'}</button><button className="is-primary" type="button" disabled={disabled || data.reports.length === 0} onClick={() => void recordDecision()}>{busy === 'record' ? 'Recording…' : finalized ? 'Decision recorded' : 'Record decision'}</button></div></footer>
  </div></AuthorPortalShell>;
}
