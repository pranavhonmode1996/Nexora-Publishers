'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import './ReviewForm.scss';

const recommendations = ['Accept', 'Minor revision', 'Major revision', 'Reject'];

export function ReviewForm({ reviewId }: { reviewId: string }) {
  const isAdaptive = reviewId.toLowerCase().includes('815') || reviewId.toLowerCase().includes('adaptive');
  const id = isAdaptive ? 'SCH-2026-815' : 'SCH-2026-803';
  const title = isAdaptive ? 'Adaptive Dose Escalation in Phase II Oncology Trials' : 'CAR-T Persistence in Solid Tumors';
  const storageKey = `scholara-review-${id}`;
  const [view, setView] = useState<'abstract' | 'full'>('abstract');
  const [scores, setScores] = useState([4, 5, 4, 4]);
  const [authorComments, setAuthorComments] = useState('Strong statistical design. Clarify washout window in Table 1.');
  const [editorComments, setEditorComments] = useState('Ready after minor table clarification.');
  const [recommendation, setRecommendation] = useState('Minor revision');
  const [noConflict, setNoConflict] = useState(false);
  const [notice, setNotice] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (!saved) return;
      const draft = JSON.parse(saved) as Record<string, unknown>;
      if (Array.isArray(draft.scores) && draft.scores.length === 4 && draft.scores.every(value => typeof value === 'number')) setScores(draft.scores);
      if (typeof draft.authorComments === 'string') setAuthorComments(draft.authorComments);
      if (typeof draft.editorComments === 'string') setEditorComments(draft.editorComments);
      if (typeof draft.recommendation === 'string' && recommendations.includes(draft.recommendation)) setRecommendation(draft.recommendation);
      if (typeof draft.noConflict === 'boolean') setNoConflict(draft.noConflict);
    } catch {
      sessionStorage.removeItem(storageKey);
    }
  }, [storageKey]);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.dataset.theme = next;
  };
  const saveDraft = () => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ scores, authorComments, editorComments, recommendation, noConflict }));
      setNotice('Review draft saved in this browser session.');
    } catch {
      setNotice('Review draft could not be saved in this browser session.');
    }
  };
  const submit = () => {
    if (!authorComments.trim()) {
      setNotice('Add comments for the author before submitting your review.');
      return;
    }
    if (!noConflict) {
      setNotice('Confirm the conflict-of-interest declaration before submitting.');
      return;
    }
    setNotice('Review submission is not connected yet. Your evaluation was not sent.');
  };

  return <div className="review-form-page">
    <header className="review-form-header"><div><Link href="/dashboard/reviewer" className="review-form-back">← Reviewer dashboard</Link><span className="review-form-title">Review <span>#{id}</span></span><span className="review-form-due">5 days remaining</span></div><div><button className="review-form-theme" type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}><svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d={theme === 'dark' ? 'M12 3a1 1 0 0 1 1 1v1a1 1 0 1 1-2 0V4a1 1 0 0 1 1-1Zm0 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm0 3a1 1 0 0 1-1-1v-1a1 1 0 1 1 2 0v1a1 1 0 0 1-1 1Z' : 'M9.37 5.51a7 7 0 0 0 9.12 9.12A9 9 0 1 1 9.37 5.5Z'} /></svg></button><button type="button" className="review-form-save" onClick={saveDraft}>Save draft</button><button type="button" className="review-form-submit" onClick={submit}>Submit review</button></div></header>

    <main className="review-form-main">
      <section className="review-manuscript" aria-labelledby="manuscript-title"><div className="review-document-tabs" role="group" aria-label="Manuscript preview"><button type="button" aria-pressed={view === 'abstract'} className={view === 'abstract' ? 'is-selected' : ''} onClick={() => setView('abstract')}>Abstract</button><button type="button" aria-pressed={view === 'full'} className={view === 'full' ? 'is-selected' : ''} onClick={() => setView('full')}>Full text</button></div><button type="button" className="review-download" onClick={() => setNotice('The manuscript PDF is not available in this preview.')}>Download PDF</button><h1 id="manuscript-title">{title}</h1>{view === 'abstract' ? <p className="review-abstract">Bayesian optimal interval design applied across 12 European oncology centers. The study evaluates safety and dose-limiting toxicities across predefined cohorts, with adaptive escalation informed by accumulating patient outcomes.</p> : <div className="review-full-text"><h2>Introduction</h2><p>Phase II oncology trials require designs that balance patient safety with efficient dose evaluation. Adaptive methods can improve decision quality across multi-center studies.</p><h2>Methods</h2><p>We applied a Bayesian optimal interval design across 12 European oncology centers. Cohort assignments were updated as outcome data became available.</p><h2>Results</h2><p>Interim analysis supported continued enrollment at the recommended dose level. Further detail is included in the submitted manuscript PDF.</p></div>}</section>

      <section className="review-evaluation" aria-labelledby="evaluation-title"><h2 id="evaluation-title">Structured Evaluation</h2><div className="review-scores">{['Originality', 'Methodology', 'Clarity', 'Significance'].map((criterion, index) => <label key={criterion}><span>{criterion} ({scores[index]}/5)</span><input type="range" min="1" max="5" step="1" value={scores[index]} aria-label={`${criterion}, ${scores[index]} out of 5`} onChange={event => setScores(current => current.map((score, i) => i === index ? Number(event.target.value) : score))} /></label>)}</div><label className="review-comment-field"><span>Comments to the author</span><textarea rows={4} value={authorComments} onChange={event => setAuthorComments(event.target.value)} placeholder="Share constructive, actionable feedback for the authors." /></label><label className="review-comment-field"><span>Confidential comments to the editor</span><textarea rows={3} value={editorComments} onChange={event => setEditorComments(event.target.value)} placeholder="Comments visible only to the editorial team." /></label><fieldset className="review-recommendation"><legend>Recommendation</legend><div>{recommendations.map(option => <button key={option} type="button" aria-pressed={recommendation === option} className={recommendation === option ? 'is-selected' : ''} onClick={() => setRecommendation(option)}>{option}</button>)}</div></fieldset><label className="review-conflict"><input type="checkbox" checked={noConflict} onChange={event => setNoConflict(event.target.checked)} /><span>I declare no conflict of interest with this manuscript.</span></label>{notice && <p className="review-form-notice" role="status">{notice}</p>}</section>
    </main>
  </div>;
}
