'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import './SubmissionDetail.scss';
import { AuthorPortalShell } from '@/components/author-portal/AuthorPortalShell';

const tabs = ['Workflow', 'Files (3)', 'Discussion', 'Publication'];
const events = [
  { title: 'Reviewer 1 submitted review', date: '14 Dec 2026', dateTime: '2026-12-14' },
  { title: 'Plagiarism check passed (4% similarity)', date: '08 Dec 2026', dateTime: '2026-12-08' },
  { title: 'Manuscript submitted', date: '07 Dec 2026', dateTime: '2026-12-07' },
];
const files = [
  { name: 'manuscript_v1.docx', type: 'Article text', size: '2.4 MB', date: '07 Dec 2026' },
  { name: 'fig1_kaplan_meier.tiff', type: 'Figure', size: '8.1 MB', date: '07 Dec 2026' },
  { name: 'supplementary_tables.xlsx', type: 'Supplementary material', size: '640 KB', date: '07 Dec 2026' },
];

export function SubmissionDetail({ submissionId }: { submissionId: string }) {
  const [activeTab, setActiveTab] = useState(0);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawNotice, setWithdrawNotice] = useState('');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const withdrawButtonRef = useRef<HTMLButtonElement>(null);
  const dialogCancelRef = useRef<HTMLButtonElement>(null);
  const hasOpenedWithdrawRef = useRef(false);
  const id = submissionId.toUpperCase().startsWith('SCH-') ? submissionId.toUpperCase() : `SCH-${submissionId.toUpperCase()}`;
  const title = id === 'SCH-2026-815' ? 'Adaptive Dose Escalation in Phase II Oncology Trials' : 'Submission record';
  const journal = 'Journal of Cancer Research Reviews & Reports';

  useEffect(() => {
    if (withdrawOpen) {
      hasOpenedWithdrawRef.current = true;
      dialogCancelRef.current?.focus();
    } else if (hasOpenedWithdrawRef.current) {
      withdrawButtonRef.current?.focus();
    }
  }, [withdrawOpen]);

  const handleTabKeys = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft' && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
    setActiveTab(next);
    tabRefs.current[next]?.focus();
  };

  return <AuthorPortalShell active="submissions" currentPage="Submission details">
    <div className="submission-detail-page">
      <header className="submission-detail-heading">
        <div>
          <div className="submission-detail-ident"><span>{id}</span><span className="submission-detail-status">In peer review</span></div>
          <h1>{title}</h1>
          <p>{journal} <span aria-hidden="true">·</span> Research Article</p>
        </div>
      </header>

      <nav className="submission-stage-track" aria-label="Manuscript stage">
        <span className="is-complete"><span aria-hidden="true">✓</span>Submission</span>
        <span className="is-current" aria-current="step"><span aria-hidden="true">●</span>Review</span>
        <span>Copyediting</span><span>Production</span>
      </nav>

      <div className="submission-detail-tabs" role="tablist" aria-label="Submission information">
        {tabs.map((tab, index) => <button key={tab} ref={element => { tabRefs.current[index] = element; }} type="button" role="tab" id={`submission-tab-${index}`} aria-controls="submission-tab-panel" aria-selected={activeTab === index} tabIndex={activeTab === index ? 0 : -1} onClick={() => setActiveTab(index)} onKeyDown={event => handleTabKeys(event, index)}>{tab}</button>)}
      </div>

      <div id="submission-tab-panel" className="submission-tab-panel" role="tabpanel" aria-labelledby={`submission-tab-${activeTab}`} tabIndex={0}>
        {activeTab === 0 && <div className="submission-detail-grid">
          <div className="submission-detail-main-column">
            <section className="submission-detail-card submission-review-card" aria-labelledby="review-stage-title">
              <h2 id="review-stage-title">Current stage: Peer Review</h2>
              <p>Two anonymous domain reviewers are evaluating your manuscript. Estimated decision by <time dateTime="2026-12-24">24 Dec 2026</time>.</p>
              <div className="submission-reviewers">
                <div><span>Reviewer 1</span><strong className="reviewer-badge reviewer-badge--done">Report submitted</strong></div>
                <div><span>Reviewer 2</span><strong className="reviewer-badge reviewer-badge--progress">In progress</strong></div>
              </div>
            </section>
            <section className="submission-detail-card submission-timeline-card" aria-labelledby="event-timeline-title">
              <h2 id="event-timeline-title">Event timeline</h2>
              <ol className="submission-event-list">{events.map((event, index) => <li key={event.title}><span className="submission-event-dot" aria-hidden="true" /><span className="submission-event-title">{event.title}{index === 2 && <small> · {id}</small>}</span><time dateTime={event.dateTime}>{event.date}</time></li>)}</ol>
            </section>
            <section className="submission-detail-card submission-invoice-card" aria-labelledby="invoice-title">
              <div><h2 id="invoice-title">APC Invoice #INV-9041</h2><p>Covered by Membership ID ETH/ONC/2027</p></div>
              <span className="submission-waived">$0 · Waived</span>
            </section>
          </div>

          <aside className="submission-detail-aside" aria-label="Submission details">
            <section className="submission-detail-card" aria-labelledby="participants-title"><h2 id="participants-title">Participants</h2><p><strong>Section Editor:</strong> Dr. Elena Rostova</p><p><strong>Corresponding:</strong> Prof. Marcus Vance</p></section>
            <section className="submission-detail-card submission-key-dates" aria-labelledby="key-dates-title"><h2 id="key-dates-title">Key dates</h2><p>Submitted: <time dateTime="2026-12-07">07 Dec 2026</time></p><p>Est. decision: <time dateTime="2026-12-24">24 Dec 2026</time></p><button ref={withdrawButtonRef} className="submission-withdraw" type="button" onClick={() => setWithdrawOpen(true)}>Withdraw submission</button>{withdrawNotice && <p className="submission-withdraw-notice" role="status">{withdrawNotice}</p>}</section>
          </aside>
        </div>}

        {activeTab === 1 && <section className="submission-detail-card submission-files-panel" aria-labelledby="files-title"><h2 id="files-title">Submitted files</h2><p>Files currently attached to manuscript {id}.</p><ul>{files.map(file => <li key={file.name}><span className="submission-file-icon" aria-hidden="true">▤</span><span className="submission-file-info"><strong>{file.name}</strong><small>{file.type} · {file.size}</small></span><time dateTime="2026-12-07">{file.date}</time></li>)}</ul><p className="submission-files-note">Downloads are unavailable in this preview.</p></section>}

        {activeTab === 2 && <section className="submission-detail-card submission-empty-panel" aria-labelledby="discussion-title"><span className="submission-empty-icon" aria-hidden="true">•••</span><h2 id="discussion-title">Editorial discussion</h2><p>Messages from the editorial office and reviewers will appear here. Discussion messaging is not connected in this preview.</p></section>}

        {activeTab === 3 && <section className="submission-detail-card submission-empty-panel" aria-labelledby="publication-title"><span className="submission-empty-icon" aria-hidden="true">▤</span><h2 id="publication-title">Publication details</h2><p>Publication information, DOI, and proof links will appear here if this manuscript is accepted.</p><span className="submission-publication-status">Awaiting peer review decision</span></section>}
      </div>

      {withdrawOpen && <div className="submission-dialog-backdrop"><section className="submission-withdraw-dialog" role="alertdialog" aria-modal="true" aria-labelledby="withdraw-title" aria-describedby="withdraw-description" onKeyDown={event => { if (event.key === 'Escape') setWithdrawOpen(false); }}><h2 id="withdraw-title">Withdraw this submission?</h2><p id="withdraw-description">Withdrawing a manuscript is usually irreversible. The request is not connected in this preview, so the submission will remain active.</p><div><button ref={dialogCancelRef} type="button" className="submission-dialog-cancel" onClick={() => setWithdrawOpen(false)}>Keep submission</button><button type="button" className="submission-dialog-confirm" onClick={() => { setWithdrawNotice('Withdrawal is not connected yet. Your submission remains active.'); setWithdrawOpen(false); }}>Confirm withdrawal</button></div></section></div>}
    </div>
  </AuthorPortalShell>;
}
