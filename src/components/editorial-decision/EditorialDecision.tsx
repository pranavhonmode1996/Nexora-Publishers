'use client';
import { useState } from 'react';
import { AuthorPortalShell } from '@/components/author-portal/AuthorPortalShell';
import './EditorialDecision.scss';

const reviews = [
  { reviewer: 'Reviewer 1', recommendation: 'Accept', scores: 'Originality 5/5 · Methodology 5/5 · Clarity 4/5', note: 'Rigorous multi-center validation with immediate clinical utility.' },
  { reviewer: 'Reviewer 2', recommendation: 'Minor Revisions', scores: 'Originality 4/5 · Methodology 5/5 · Clarity 4/5', note: 'Add 95% confidence bands to Figure 2B and clarify washout window.' },
];

export function EditorialDecision({ submissionId }: { submissionId: string }) {
 const [decision,setDecision]=useState('Minor Revisions'); const [letter,setLetter]=useState('Dear Prof. Vance,\n\nThank you for submitting your manuscript to Journal of Cancer Research. After careful consideration of the reviewer reports, we invite you to submit a revised version addressing the comments below.'); const [notice,setNotice]=useState('');
 return <AuthorPortalShell variant="editor" active="submissions" currentPage="Editorial Decision"><div className="editorial-decision">
  <header className="editorial-decision__header"><div><span>EDITORIAL WORKSPACE · {submissionId}</span><h1>Editorial decision</h1><p>Review both reports and prepare a decision for the author.</p></div><a href="/dashboard/editor">← Editorial pipeline</a></header>
  {notice&&<p className="editorial-decision__notice" role="status">{notice}</p>}
  <section className="editorial-decision__manuscript"><span>MANUSCRIPT</span><h2>Biomarker-Guided Neoadjuvant Therapy in Melanoma</h2><p>Prof. Marcus Vance <i>·</i> Journal of Cancer Research <i>·</i> Oncology</p></section>
  <section className="editorial-decision__reviews" aria-label="Reviewer reports">{reviews.map((review)=><article className="editorial-decision__review" key={review.reviewer}><div className="editorial-decision__review-head"><h2>{review.reviewer}</h2><span className={review.recommendation==='Accept'?'is-accept':''}>{review.recommendation}</span></div><p className="editorial-decision__scores">{review.scores}</p><blockquote>“{review.note}”</blockquote><button type="button" onClick={()=>setNotice(`${review.reviewer} report opened in this preview.`)}>Read full report ↗</button></article>)}</section>
  <section className="editorial-decision__compose"><div className="editorial-decision__decision"><label htmlFor="decision-select">Select decision</label><select id="decision-select" value={decision} onChange={e=>setDecision(e.target.value)}><option>Accept</option><option>Minor Revisions</option><option>Major Revisions</option><option>Decline</option></select><p>{decision==='Accept'?'Accepting may generate an APC invoice or apply an eligible membership waiver.':decision==='Minor Revisions'?'The author will have 14 days to return revisions.':decision==='Major Revisions'?'A new review round will be required.':'The submission will be closed.'}</p></div><div className="editorial-decision__letter"><label htmlFor="decision-letter">Decision letter to author</label><textarea id="decision-letter" value={letter} onChange={e=>setLetter(e.target.value)} rows={7}/><small>Personalize the letter before recording your decision.</small></div></section>
  <footer className="editorial-decision__footer"><span>Changes are held locally in this preview.</span><div><button type="button" onClick={()=>setNotice('Draft saved locally for this preview.')}>Save as draft</button><button className="is-primary" type="button" onClick={()=>setNotice(`${decision} decision prepared. It has not been sent or recorded.`)}>Record decision</button></div></footer>
  <p className="editorial-decision__note">Preview only. No decision letter is sent, no invoice is generated, and no journal record is changed.</p>
 </div></AuthorPortalShell>
}
