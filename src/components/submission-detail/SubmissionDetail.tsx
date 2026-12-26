'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useRouter } from 'next/navigation';
import './SubmissionDetail.scss';
import { AuthorPortalShell } from '@/components/author-portal/AuthorPortalShell';
import type { AuthorManuscript } from '@/lib/data/author';

const dateLabel = (timestamp: number) => timestamp ? new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' }).format(timestamp) : 'Not available';
const dateTime = (timestamp: number) => timestamp ? new Date(timestamp).toISOString() : undefined;

export function SubmissionDetail({ submission, userName, userAvatar }: { submission: AuthorManuscript; userName: string; userAvatar: string }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState(0);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawNotice, setWithdrawNotice] = useState('');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const withdrawButtonRef = useRef<HTMLButtonElement>(null);
  const dialogCancelRef = useRef<HTMLButtonElement>(null);
  const hasOpenedWithdrawRef = useRef(false);
  const tabs = ['Workflow', `Files (${submission.files.length})`, 'Discussion', 'Publication'];
  const id = submission.manuscriptNumber;
  const stage = submission.status.replaceAll('_', ' ');
  const submittedLabel = dateLabel(submission.submittedAt || 0);
  const submittedDateTime = dateTime(submission.submittedAt || 0);
  const canWithdraw = submission.status === 'SUBMITTED' || submission.status === 'UNDER_REVIEW';
  const decisionLabel = submission.editorialDecision?.decision.replaceAll('_', ' ').toLowerCase();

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

  return <AuthorPortalShell active="submissions" currentPage="Submission details" userName={userName} userAvatar={userAvatar}>
    <div className="submission-detail-page">
      <header className="submission-detail-heading">
        <div>
          <div className="submission-detail-ident"><span>{id}</span><span className="submission-detail-status">{stage}</span></div>
          <h1>{submission.title || 'Untitled manuscript'}</h1>
          <p>{submission.journalName} <span aria-hidden="true">·</span> {submission.articleType}</p>
        </div>
      </header>

      <nav className="submission-stage-track" aria-label="Manuscript stage">
        <span className={submission.status !== 'DRAFT' ? 'is-complete' : 'is-current'}><span aria-hidden="true">{submission.status !== 'DRAFT' ? '✓' : '●'}</span>Submission</span>
        <span className={['UNDER_REVIEW', 'REVISION_REQUESTED'].includes(submission.status) ? 'is-current' : ''} aria-current={['UNDER_REVIEW', 'REVISION_REQUESTED'].includes(submission.status) ? 'step' : undefined}><span aria-hidden="true">●</span>{stage}</span>
        <span className={submission.status === 'ACCEPTED' ? 'is-complete' : ''}>Copyediting</span><span className={submission.status === 'PUBLISHED' ? 'is-complete' : ''}>Production</span>
      </nav>

      <div className="submission-detail-tabs" role="tablist" aria-label="Submission information">
        {tabs.map((tab, index) => <button key={tab} ref={element => { tabRefs.current[index] = element; }} type="button" role="tab" id={`submission-tab-${index}`} aria-controls="submission-tab-panel" aria-selected={activeTab === index} tabIndex={activeTab === index ? 0 : -1} onClick={() => setActiveTab(index)} onKeyDown={event => handleTabKeys(event, index)}>{tab}</button>)}
      </div>

      <div id="submission-tab-panel" className="submission-tab-panel" role="tabpanel" aria-labelledby={`submission-tab-${activeTab}`} tabIndex={0}>
        {activeTab === 0 && <div className="submission-detail-grid">
          <div className="submission-detail-main-column">
            <section className="submission-detail-card submission-review-card" aria-labelledby="review-stage-title">
              <h2 id="review-stage-title">Current stage: {stage}</h2>
              <p>Current status: {stage}. {submission.submittedAt ? <>Submitted <time dateTime={submittedDateTime}>{submittedLabel}</time>.</> : 'This manuscript has not been submitted yet.'}</p>
            </section>
            {submission.editorialDecision && <section className="submission-detail-card submission-decision-letter" aria-labelledby="editorial-decision-title"><span className="submission-detail-decision-label">EDITORIAL DECISION · {decisionLabel}</span><h2 id="editorial-decision-title">A decision has been recorded</h2><p>Recorded <time dateTime={dateTime(submission.editorialDecision.decidedAt)}>{dateLabel(submission.editorialDecision.decidedAt)}</time>.</p><div>{submission.editorialDecision.letter}</div></section>}
            <section className="submission-detail-card submission-timeline-card" aria-labelledby="event-timeline-title">
              <h2 id="event-timeline-title">Event timeline</h2>
              {submission.history.length ? <ol className="submission-event-list">{submission.history.map((event) => <li key={event.id}><span className="submission-event-dot" aria-hidden="true" /><span className="submission-event-title">{event.note || `${event.fromStatus ? `${event.fromStatus.replaceAll('_', ' ')} → ` : ''}${event.toStatus.replaceAll('_', ' ')}`}<small> · {id}</small></span><time dateTime={dateTime(event.createdAt)}>{dateLabel(event.createdAt)}</time></li>)}</ol> : <p>No status updates are available yet.</p>}
            </section>
            <section className="submission-detail-card submission-invoice-card" aria-labelledby="invoice-title"><div><h2 id="invoice-title">Publication and billing</h2><p>Invoice details will appear when they are added to this manuscript.</p></div></section>
          </div>

          <aside className="submission-detail-aside" aria-label="Submission details">
            <section className="submission-detail-card" aria-labelledby="participants-title"><h2 id="participants-title">Authors</h2>{submission.authors.length ? submission.authors.map((author) => <p key={author}>{author}</p>) : <p>Author information is not available.</p>}</section>
            <section className="submission-detail-card submission-key-dates" aria-labelledby="key-dates-title"><h2 id="key-dates-title">Key dates</h2><p>Submitted: {submission.submittedAt ? <time dateTime={submittedDateTime}>{submittedLabel}</time> : 'Not submitted'}</p><p>Last updated: <time dateTime={dateTime(submission.updatedAt)}>{dateLabel(submission.updatedAt)}</time></p>{canWithdraw && <button ref={withdrawButtonRef} className="submission-withdraw" type="button" onClick={() => setWithdrawOpen(true)}>Withdraw submission</button>}{withdrawNotice && <p className="submission-withdraw-notice" role="status">{withdrawNotice}</p>}</section>
          </aside>
        </div>}

        {activeTab === 1 && <section className="submission-detail-card submission-files-panel" aria-labelledby="files-title"><h2 id="files-title">Submitted files</h2><p>Files currently attached to manuscript {id}.</p>{submission.files.length ? <ul>{submission.files.map((file) => <li key={file.id}><span className="submission-file-icon" aria-hidden="true">▤</span><span className="submission-file-info"><strong>{file.fileName}</strong><small>{file.fileType} · {(file.fileSize / 1024 / 1024).toFixed(2)} MB</small></span><time dateTime={dateTime(file.uploadedAt)}>{dateLabel(file.uploadedAt)}</time><a href={`/api/author/submissions/${encodeURIComponent(submission.id)}/files/${encodeURIComponent(file.id)}`}>Download</a></li>)}</ul> : <p>No files have been uploaded.</p>}</section>}

        {activeTab === 2 && <section className="submission-detail-card submission-empty-panel" aria-labelledby="discussion-title"><span className="submission-empty-icon" aria-hidden="true">•••</span><h2 id="discussion-title">Editorial discussion</h2><p>Messages from the editorial office and reviewers will appear here. Discussion messaging is not connected in this preview.</p></section>}

        {activeTab === 3 && <section className="submission-detail-card submission-empty-panel" aria-labelledby="publication-title"><span className="submission-empty-icon" aria-hidden="true">▤</span><h2 id="publication-title">Publication details</h2><p>{submission.status === 'PUBLISHED' ? 'Publication information has not been added yet.' : 'Publication information, DOI, and proof links will appear here if this manuscript is accepted.'}</p><span className="submission-publication-status">{stage}</span></section>}
      </div>

      {withdrawOpen && <div className="submission-dialog-backdrop"><section className="submission-withdraw-dialog" role="alertdialog" aria-modal="true" aria-labelledby="withdraw-title" aria-describedby="withdraw-description" onKeyDown={event => { if (event.key === 'Escape') setWithdrawOpen(false); }}><h2 id="withdraw-title">Withdraw this submission?</h2><p id="withdraw-description">This will update the manuscript status and notify your author account.</p><div><button ref={dialogCancelRef} type="button" className="submission-dialog-cancel" onClick={() => setWithdrawOpen(false)}>Keep submission</button><button type="button" className="submission-dialog-confirm" onClick={async () => { const response = await fetch(`/api/author/submissions/${encodeURIComponent(submission.id)}/withdraw`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ note: 'Withdrawn by author.' }) }); const result = await response.json().catch(() => null) as { error?: string } | null; if (!response.ok) setWithdrawNotice(result?.error || 'Could not withdraw this submission.'); else { setWithdrawNotice('Submission withdrawn.'); router.refresh(); } setWithdrawOpen(false); }}>Confirm withdrawal</button></div></section></div>}
    </div>
  </AuthorPortalShell>;
}
