'use client';

import { useMemo, useState } from 'react';
import { AuthorPortalShell } from '@/components/author-portal/AuthorPortalShell';
import './SubmissionTriage.scss';

const reviewerData = [
  { name: 'Dr. Priya Nair', expertise: 'Melanoma, microRNA', load: '1 active', turnaround: '8 days' },
  { name: 'Prof. Sofia Lindqvist', expertise: 'Immunotherapy, Biomarkers', load: '2 active', turnaround: '11 days' },
  { name: 'Dr. Mateo Alvarez', expertise: 'Oncology, clinical trials', load: '0 active', turnaround: '9 days' },
];

export function SubmissionTriage({ submissionId }: { submissionId: string }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>(['Prof. Sofia Lindqvist']);
  const [notice, setNotice] = useState('');
  const reviewers = useMemo(() => reviewerData.filter((reviewer) => `${reviewer.name} ${reviewer.expertise}`.toLowerCase().includes(query.toLowerCase())), [query]);

  function toggleReviewer(name: string) {
    setSelected((current) => current.includes(name) ? current.filter((item) => item !== name) : [...current, name]);
  }

  return <AuthorPortalShell variant="editor" active="submissions" currentPage="Submission Triage">
    <div className="submission-triage">
      <div className="submission-triage__header"><div><p className="submission-triage__eyebrow">EDITORIAL WORKSPACE <span>{submissionId}</span></p><h1>Submission Triage</h1></div><a href="/dashboard/editor" className="submission-triage__back">← Editorial pipeline</a></div>
      {notice && <p className="submission-triage__notice" role="status">{notice}</p>}
      <div className="submission-triage__top-grid">
        <section className="submission-triage__card submission-triage__manuscript" aria-labelledby="triage-manuscript-title">
          <div className="submission-triage__manuscript-heading"><div><span className="submission-triage__label">MANUSCRIPT</span><h2 id="triage-manuscript-title">Biomarker-Guided Neoadjuvant Therapy in Melanoma</h2></div><span className="submission-triage__similarity"><strong>4%</strong> Similarity <a href="#similarity-report">View report</a></span></div>
          <p>We evaluate circulating microRNA signatures across 420 stage III melanoma patients to identify biomarkers associated with response to neoadjuvant therapy.</p>
          <dl className="submission-triage__metadata"><div><dt>Submitting author</dt><dd>Dr. Elena Rostova</dd></div><div><dt>Journal</dt><dd>Journal of Cancer Research</dd></div><div><dt>Section</dt><dd>Oncology</dd></div><div><dt>Submitted</dt><dd>Dec 12, 2026</dd></div></dl>
          <div className="submission-triage__files"><a href="#manuscript-file" aria-label="Manuscript file, download unavailable in preview">▤ <span>manuscript.docx</span></a><a href="#figure-file" aria-label="Figures archive, download unavailable in preview">▧ <span>figures.zip</span></a></div>
        </section>
        <aside className="submission-triage__card submission-triage__actions" aria-labelledby="triage-actions-title"><span className="submission-triage__label">NEXT STEP</span><h2 id="triage-actions-title">Editorial actions</h2><p>Choose how this submission should proceed.</p><button className="submission-triage__primary" onClick={() => setNotice('Ready for review. Reviewer selection is saved in this preview only.')} type="button">Send to review</button><button onClick={() => setNotice('A request for changes is prepared in this preview only.')} type="button">Request changes</button><button className="submission-triage__reject" onClick={() => setNotice('Desk rejection is prepared in this preview only.')} type="button">Desk reject</button></aside>
      </div>
      <section className="submission-triage__card submission-triage__reviewers" aria-labelledby="reviewer-heading">
        <div className="submission-triage__reviewer-header"><div><span className="submission-triage__label">EXPERTISE MATCH</span><h2 id="reviewer-heading">Assign reviewers</h2><p>Select reviewers and set a response deadline.</p></div><div className="submission-triage__reviewer-controls"><label><span className="visually-hidden">Search reviewer name or expertise</span><input type="search" placeholder="Search reviewer expertise…" value={query} onChange={(event) => setQuery(event.target.value)} /></label><label>Review deadline<input type="date" defaultValue="2026-12-30" /></label></div></div>
        <div className="submission-triage__table-wrap"><table><thead><tr><th scope="col">Reviewer</th><th scope="col">Expertise</th><th scope="col">Load</th><th scope="col">Avg. turnaround</th><th scope="col">Action</th></tr></thead><tbody>{reviewers.map((reviewer) => <tr key={reviewer.name}><th scope="row">{reviewer.name}</th><td>{reviewer.expertise}</td><td>{reviewer.load}</td><td>{reviewer.turnaround}</td><td><button type="button" aria-pressed={selected.includes(reviewer.name)} onClick={() => toggleReviewer(reviewer.name)}>{selected.includes(reviewer.name) ? 'Selected ✓' : 'Invite'}</button></td></tr>)}</tbody></table>{reviewers.length === 0 && <p className="submission-triage__empty">No reviewers match that search.</p>}</div>
        <div className="submission-triage__footer"><span>{selected.length} reviewer{selected.length === 1 ? '' : 's'} selected</span><button className="submission-triage__primary" type="button" onClick={() => setNotice(`${selected.length} reviewer invitation${selected.length === 1 ? '' : 's'} prepared. Sending is not connected in this preview.`)}>Send invitations</button></div>
        <p className="submission-triage__preview-note">Preview only. Decisions and reviewer invitations are not sent or saved to a journal system.</p>
      </section>
    </div>
  </AuthorPortalShell>;
}
