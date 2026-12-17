'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AuthorPortalShell } from '@/components/author-portal/AuthorPortalShell';
import './ReviewerDashboard.scss';

export function ReviewerDashboard() {
  const [invitation, setInvitation] = useState<'pending' | 'accepted' | 'declined'>('pending');
  const [notice, setNotice] = useState('');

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
      <section className="reviewer-stats" aria-label="Review activity summary"><article><span>Pending invitations</span><strong>{invitation === 'pending' ? 2 : 1}</strong></article><article><span>Active reviews</span><strong>3</strong></article><article><span>Completed (2026)</span><strong>14</strong></article><article><span>Avg turnaround</span><strong className="reviewer-stat-success">9d</strong></article></section>

      <div className="reviewer-dashboard-grid">
        <section className="reviewer-main-column" aria-label="Invitations and reviews">
          <section id="invitations" className="reviewer-section"><div className="reviewer-section-heading"><h2>Pending Invitations</h2><span>{invitation === 'pending' ? '2 pending' : '1 pending'}</span></div>
            {invitation === 'pending' ? <article className="reviewer-invitation"><div className="reviewer-invitation-meta"><span className="reviewer-journal-chip">J. Cancer Research</span><time dateTime="2026-12-28">Due: 28 Dec 2026</time></div><h3>Multiplex Methylation Panels in Stage I Lung Screening</h3><p>Abstract: We validate a 42-loci cell-free methylation signature across 680 screening participants...</p><div className="reviewer-invitation-actions"><button type="button" onClick={() => { setInvitation('accepted'); setNotice('Invitation accepted in this preview. The journal was not notified.'); }}>Accept invitation</button><button type="button" onClick={() => { setInvitation('declined'); setNotice('Invitation declined in this preview. The journal was not notified.'); }}>Decline</button></div></article> : <article className="reviewer-invitation reviewer-invitation--handled"><strong>{invitation === 'accepted' ? 'Invitation accepted' : 'Invitation declined'}</strong><p>This response is stored only in this preview and has not been sent to the journal.</p><button type="button" onClick={() => { setInvitation('pending'); setNotice(''); }}>Undo preview response</button></article>}
          </section>

          <section id="active" className="reviewer-active-card"><h2>Active Reviews</h2><div className="reviewer-table-wrap"><table><thead><tr><th scope="col">Manuscript</th><th scope="col">Due date</th><th scope="col">Action</th></tr></thead><tbody><tr><th scope="row">CAR-T Persistence in Solid Tumors</th><td><span className="review-due review-due--overdue">Overdue 1d</span></td><td><Link href="/dashboard/reviewer/reviews/SCH-2026-803">Open form</Link></td></tr><tr><th scope="row">Adaptive Dose Escalation Phase II</th><td><span className="review-due review-due--soon">Due 24 Dec</span></td><td><Link href="/dashboard/reviewer/reviews/SCH-2026-815">Open form</Link></td></tr></tbody></table></div></section>
          <section id="completed" className="reviewer-completed-anchor"><h2>Completed reviews</h2><p>14 reviews completed in 2026. Your annual recognition is available to download.</p></section>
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
