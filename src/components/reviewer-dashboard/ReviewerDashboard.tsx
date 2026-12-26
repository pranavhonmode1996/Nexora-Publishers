'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AuthorPortalShell } from '@/components/author-portal/AuthorPortalShell';
import './ReviewerDashboard.scss';

type Invitation = { id: string; submissionId: string; manuscriptNumber: string; title: string; journalName: string; authorName: string; status: 'PENDING' | 'ACCEPTED' | 'DECLINED'; reportStatus: 'SUBMITTED' | null; dueAt: number; createdAt: number; editorId: string };

export function ReviewerDashboard({ invitations: initialInvitations }: { invitations: Invitation[] }) {
  const [invitations, setInvitations] = useState(initialInvitations);
  const [busyInvitation, setBusyInvitation] = useState('');
  const [notice, setNotice] = useState('');
  const activeReviews = invitations.filter((item) => item.status === 'ACCEPTED' && item.reportStatus !== 'SUBMITTED');
  const completedReviews = invitations.filter((item) => item.reportStatus === 'SUBMITTED');

  async function respondToInvitation(id: string, response: 'ACCEPTED' | 'DECLINED') {
    setBusyInvitation(id);
    try {
      const result = await fetch(`/api/reviewer/invitations/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ response }),
      });
      const payload = await result.json().catch(() => null) as { error?: string } | null;
      if (!result.ok) throw new Error(payload?.error || 'Could not save your response.');
      setInvitations((current) => current.map((item) => item.id === id ? { ...item, status: response } : item));
      setNotice(response === 'ACCEPTED' ? 'Invitation accepted. The editor has been notified.' : 'Invitation declined. The editor has been notified.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not save your response.');
    } finally {
      setBusyInvitation('');
    }
  }

  const downloadCertificate = () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="700" viewBox="0 0 1000 700"><rect width="1000" height="700" fill="#f3e8ff"/><rect x="28" y="28" width="944" height="644" rx="24" fill="none" stroke="#824500" stroke-width="3"/><text x="500" y="180" text-anchor="middle" font-family="Georgia" font-size="44" fill="#581c87">Reviewer Recognition 2026</text><text x="500" y="300" text-anchor="middle" font-family="Arial" font-size="28" fill="#302343">Scholara Publishing</text><text x="500" y="390" text-anchor="middle" font-family="Georgia" font-size="36" fill="#302343">14 completed peer reviews</text><text x="500" y="530" text-anchor="middle" font-family="Arial" font-size="18" fill="#302343">PREVIEW CERTIFICATE · Not verified</text></svg>';
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'scholara-reviewer-recognition-preview.svg';
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice('Preview certificate downloaded. It is not an official verified certificate.');
  };

  return <AuthorPortalShell variant="reviewer" active="dashboard" currentPage="Reviewer Dashboard">
    <div className="reviewer-dashboard">
      <h1>Reviewer Dashboard</h1>
      <section className="reviewer-stats" aria-label="Review activity summary"><article><span>Pending invitations</span><strong>{invitations.filter((item) => item.status === 'PENDING').length}</strong></article><article><span>Active reviews</span><strong>{activeReviews.length}</strong></article><article><span>Completed reviews</span><strong>{completedReviews.length}</strong></article><article><span>Avg turnaround</span><strong className="reviewer-stat-success">—</strong></article></section>

      <div className="reviewer-dashboard-grid">
        <section className="reviewer-main-column" aria-label="Invitations and reviews">
          <section id="invitations" className="reviewer-section"><div className="reviewer-section-heading"><h2>Review Invitations</h2><span>{invitations.filter((item) => item.status === 'PENDING').length} pending</span></div>
            {invitations.length ? invitations.map((invitation) => <article className={`reviewer-invitation${invitation.status === 'PENDING' ? '' : ' reviewer-invitation--handled'}`} key={invitation.id}><div className="reviewer-invitation-meta"><span className="reviewer-journal-chip">{invitation.journalName}</span><time dateTime={new Date(invitation.dueAt).toISOString()}>{invitation.dueAt ? `Due: ${new Date(invitation.dueAt).toLocaleDateString('en-US', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric' })}` : 'No deadline set'}</time></div><h3>{invitation.title}</h3><p>{invitation.manuscriptNumber} · Submitted by {invitation.authorName}</p>{invitation.status === 'PENDING' ? <div className="reviewer-invitation-actions"><button type="button" disabled={Boolean(busyInvitation)} onClick={() => void respondToInvitation(invitation.id, 'ACCEPTED')}>{busyInvitation === invitation.id ? 'Saving…' : 'Accept invitation'}</button><button type="button" disabled={Boolean(busyInvitation)} onClick={() => void respondToInvitation(invitation.id, 'DECLINED')}>Decline</button></div> : <strong>Invitation {invitation.status.toLowerCase()}</strong>}</article>) : <article className="reviewer-invitation reviewer-invitation--handled"><strong>No review invitations yet</strong><p>New invitations from editors will appear here.</p></article>}
          </section>

          <section id="active" className="reviewer-active-card"><h2>Active Reviews</h2>{activeReviews.length ? <div className="reviewer-table-wrap"><table><thead><tr><th scope="col">Manuscript</th><th scope="col">Due date</th><th scope="col">Action</th></tr></thead><tbody>{activeReviews.map((item) => <tr key={item.id}><th scope="row">{item.title}<small>{item.manuscriptNumber}</small></th><td>{item.dueAt ? new Date(item.dueAt).toLocaleDateString('en-US', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric' }) : 'No deadline'}</td><td><Link href={`/dashboard/reviewer/reviews/${encodeURIComponent(item.id)}`}>Open form</Link></td></tr>)}</tbody></table></div> : <p className="reviewer-empty-state">Accept an invitation to see an active review here.</p>}</section>
          <section id="completed" className="reviewer-completed-anchor"><h2>Completed reviews</h2>{completedReviews.length ? <ul>{completedReviews.map((item) => <li key={item.id}>{item.title} · {item.manuscriptNumber}</li>)}</ul> : <p>No review reports have been submitted yet.</p>}</section>
        </section>

        <aside className="reviewer-side-column" aria-label="Reviewer profile and recognition">
          <section id="profile" className="reviewer-profile-card"><div><h2>Reviewer Profile</h2><strong>90%</strong></div><div className="reviewer-profile-progress" role="progressbar" aria-label="Reviewer profile completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={90}><span /></div><p>Expertise</p><div className="reviewer-expertise"><span>ctDNA</span><span>Immunotherapy</span></div><Link href="#profile">Complete your reviewer profile</Link></section>
          <section className="reviewer-recognition-card"><span className="reviewer-award" aria-hidden="true">✦</span><h2>2026 Reviewer Recognition</h2><p>Download your verified peer-review contribution certificate for 14 completed reviews.</p><button type="button" onClick={downloadCertificate}>Download certificate</button></section>
        </aside>
      </div>
      {notice && <p className="reviewer-notice" role="status">{notice}<button type="button" aria-label="Dismiss message" onClick={() => setNotice('')}>×</button></p>}
      <span id="settings" className="visually-hidden">Reviewer settings</span>
    </div>
  </AuthorPortalShell>;
}
