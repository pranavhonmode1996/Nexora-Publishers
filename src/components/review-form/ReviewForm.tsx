'use client';

import { useState } from 'react';
import Link from 'next/link';
import './ReviewForm.scss';

type Recommendation = 'ACCEPT' | 'MINOR_REVISION' | 'MAJOR_REVISION' | 'REJECT';
type Scores = { originality: number; methodology: number; clarity: number; significance: number };
type Report = { scores: Scores; authorComments: string; editorComments: string; recommendation: Recommendation; noConflict: boolean; submittedAt: number };
type ReviewData = {
  id: string;
  submissionId: string;
  manuscriptNumber: string;
  title: string;
  abstract: string;
  journalName: string;
  dueAt: number;
  files: { id: string; fileName: string; fileSize: number; fileType: string }[];
  draft: (Omit<Report, 'submittedAt'> & { updatedAt: number }) | null;
  report: Report | null;
};

const recommendations: { value: Recommendation; label: string }[] = [
  { value: 'ACCEPT', label: 'Accept' },
  { value: 'MINOR_REVISION', label: 'Minor revision' },
  { value: 'MAJOR_REVISION', label: 'Major revision' },
  { value: 'REJECT', label: 'Reject' },
];
const emptyScores: Scores = { originality: 3, methodology: 3, clarity: 3, significance: 3 };

function formatDate(timestamp: number) {
  if (!timestamp) return 'No deadline set';
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', dateStyle: 'medium' }).format(timestamp);
}

export function ReviewForm({ review }: { review: ReviewData }) {
  const saved = review.report ?? review.draft;
  const [view, setView] = useState<'abstract' | 'files'>('abstract');
  const [scores, setScores] = useState<Scores>(saved?.scores ?? emptyScores);
  const [authorComments, setAuthorComments] = useState(saved?.authorComments ?? '');
  const [editorComments, setEditorComments] = useState(saved?.editorComments ?? '');
  const [recommendation, setRecommendation] = useState<Recommendation>(saved?.recommendation ?? 'MINOR_REVISION');
  const [noConflict, setNoConflict] = useState(saved?.noConflict ?? false);
  const [submitted, setSubmitted] = useState(Boolean(review.report));
  const [busy, setBusy] = useState<'draft' | 'submit' | ''>('');
  const [notice, setNotice] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const payload = () => ({ scores, authorComments, editorComments, recommendation, noConflict });
  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.dataset.theme = next;
  };

  async function saveDraft() {
    setBusy('draft');
    setNotice('');
    try {
      const response = await fetch(`/api/reviewer/reviews/${encodeURIComponent(review.id)}`, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload()),
      });
      const result = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(result?.error || 'Could not save the review draft.');
      setNotice('Draft saved to your reviewer account.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not save the review draft.');
    } finally {
      setBusy('');
    }
  }

  async function submit() {
    if (authorComments.trim().length < 10) {
      setNotice('Add at least 10 characters of constructive feedback for the author.');
      return;
    }
    if (!noConflict) {
      setNotice('Confirm the conflict-of-interest declaration before submitting.');
      return;
    }
    setBusy('submit');
    setNotice('');
    try {
      const response = await fetch(`/api/reviewer/reviews/${encodeURIComponent(review.id)}`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload()),
      });
      const result = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(result?.error || 'Could not submit the review report.');
      setSubmitted(true);
      setNotice('Review report submitted. The editor has been notified.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not submit the review report.');
    } finally {
      setBusy('');
    }
  }

  const disabled = submitted || Boolean(busy);
  return <div className="review-form-page">
    <header className="review-form-header"><div><Link href="/dashboard/reviewer" className="review-form-back">← Reviewer dashboard</Link><span className="review-form-title">Review <span>#{review.manuscriptNumber}</span></span><span className="review-form-due">Due: {formatDate(review.dueAt)}</span></div><div><button className="review-form-theme" type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}><svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d={theme === 'dark' ? 'M12 3a1 1 0 0 1 1 1v1a1 1 0 1 1-2 0V4a1 1 0 0 1 1-1Zm0 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm0 3a1 1 0 0 1-1-1v-1a1 1 0 1 1 2 0v1a1 1 0 0 1-1 1Z' : 'M9.37 5.51a7 7 0 0 0 9.12 9.12A9 9 0 1 1 9.37 5.5Z'} /></svg></button><button type="button" className="review-form-save" onClick={() => void saveDraft()} disabled={disabled}>{busy === 'draft' ? 'Saving…' : submitted ? 'Submitted' : 'Save draft'}</button><button type="button" className="review-form-submit" onClick={() => void submit()} disabled={disabled}>{busy === 'submit' ? 'Submitting…' : submitted ? 'Review submitted' : 'Submit review'}</button></div></header>

    <main className="review-form-main">
      <section className="review-manuscript" aria-labelledby="manuscript-title"><div className="review-document-tabs" role="group" aria-label="Manuscript details"><button type="button" aria-pressed={view === 'abstract'} className={view === 'abstract' ? 'is-selected' : ''} onClick={() => setView('abstract')}>Abstract</button><button type="button" aria-pressed={view === 'files'} className={view === 'files' ? 'is-selected' : ''} onClick={() => setView('files')}>Files ({review.files.length})</button></div><h1 id="manuscript-title">{review.title}</h1><p className="review-manuscript-journal">{review.journalName} · {review.manuscriptNumber}</p>{view === 'abstract' ? <p className="review-abstract">{review.abstract || 'No abstract was provided with this manuscript.'}</p> : <div className="review-file-list">{review.files.length ? review.files.map((file) => <a key={file.id} href={`/api/reviewer/reviews/${encodeURIComponent(review.id)}/files/${encodeURIComponent(file.id)}`}><span aria-hidden="true">▤</span><span><strong>{file.fileName}</strong><small>{(file.fileSize / 1024 / 1024).toFixed(2)} MB · {file.fileType}</small></span><span aria-hidden="true">↓</span></a>) : <p>No manuscript files are available.</p>}</div>}</section>

      <section className="review-evaluation" aria-labelledby="evaluation-title"><h2 id="evaluation-title">Structured Evaluation</h2><div className="review-scores">{(['originality', 'methodology', 'clarity', 'significance'] as const).map((criterion) => <label key={criterion}><span>{criterion[0].toUpperCase() + criterion.slice(1)} ({scores[criterion]}/5)</span><input type="range" min="1" max="5" step="1" value={scores[criterion]} aria-label={`${criterion}, ${scores[criterion]} out of 5`} disabled={disabled} onChange={(event) => setScores((current) => ({ ...current, [criterion]: Number(event.target.value) }))} /></label>)}</div><label className="review-comment-field"><span>Comments to the author</span><textarea rows={4} value={authorComments} disabled={disabled} onChange={(event) => setAuthorComments(event.target.value)} placeholder="Share constructive, actionable feedback for the authors." /></label><label className="review-comment-field"><span>Confidential comments to the editor</span><textarea rows={3} value={editorComments} disabled={disabled} onChange={(event) => setEditorComments(event.target.value)} placeholder="Comments visible only to the editorial team." /></label><fieldset className="review-recommendation" disabled={disabled}><legend>Recommendation</legend><div>{recommendations.map((option) => <button key={option.value} type="button" aria-pressed={recommendation === option.value} className={recommendation === option.value ? 'is-selected' : ''} onClick={() => setRecommendation(option.value)}>{option.label}</button>)}</div></fieldset><label className="review-conflict"><input type="checkbox" checked={noConflict} disabled={disabled} onChange={(event) => setNoConflict(event.target.checked)} /><span>I declare no conflict of interest with this manuscript.</span></label>{review.report && <p className="review-submitted-at">Submitted {formatDate(review.report.submittedAt)}</p>}{notice && <p className="review-form-notice" role="status">{notice}</p>}</section>
    </main>
  </div>;
}
