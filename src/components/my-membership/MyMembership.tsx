'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AuthorPortalShell } from '@/components/author-portal/AuthorPortalShell';
import './MyMembership.scss';

export function MyMembership() {
  const [publicProfile, setPublicProfile] = useState(true);
  const [notice, setNotice] = useState('');
  const memberId = 'ETH/ONC/2027';
  const qrCells = Array.from({ length: 441 }, (_, index) => {
    const row = Math.floor(index / 21);
    const col = index % 21;
    const inFinder = (row < 7 && col < 7) || (row < 7 && col > 13) || (row > 13 && col < 7);
    if (inFinder) {
      const r = row < 7 ? row : row - 14;
      const c = col < 7 ? col : col - 14;
      return r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4);
    }
    return ((row * 7 + col * 11 + row * col) % 5) < 2;
  });

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(memberId);
      setNotice('Membership ID copied to clipboard.');
    } catch {
      setNotice('Clipboard access is unavailable. Copy the ID from the card: ETH/ONC/2027.');
    }
  };
  const downloadCard = () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="540" viewBox="0 0 900 540"><rect width="900" height="540" rx="28" fill="#005f5b"/><text x="60" y="90" fill="#fff" font-family="Arial" font-size="28">Scholara Digital Member ID</text><text x="60" y="220" fill="#fff" font-family="Georgia" font-size="44">Prof. Marcus Vance</text><text x="60" y="280" fill="#d7ece7" font-family="Arial" font-size="24">Journal of Cancer Research Reviews</text><text x="60" y="380" fill="#fff" font-family="monospace" font-size="22">ID: ETH/ONC/2027</text><text x="60" y="430" fill="#d7ece7" font-family="Arial" font-size="20">Valid until 31 Oct 2027</text><text x="720" y="480" fill="#d7ece7" font-family="Arial" font-size="14">PREVIEW CARD</text></svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'scholara-member-card.svg';
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice('A preview membership card was downloaded. It is not a scannable pass.');
  };

  return <AuthorPortalShell active="membership" currentPage="My Membership">
    <div className="my-membership-page">
      <h1>My Membership</h1>
      {notice && <p className="membership-notice" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label="Dismiss message">×</button></p>}
      <div className="membership-main-grid">
        <section className="member-id-card" aria-labelledby="member-card-title">
          <div className="member-card-top"><h2 id="member-card-title">Scholara Digital Member ID</h2><span>Active</span></div>
          <div className="member-card-details"><div><h3>Prof. Marcus Vance</h3><p>Journal of Cancer Research Reviews</p><p className="member-id-number">ID: {memberId} · Valid until 31 Oct 2027</p></div><div className="member-qr-preview" aria-label="QR code preview, not scannable"><div className="member-qr-grid" aria-hidden="true">{qrCells.map((dark, index) => <i key={index} className={dark ? 'is-dark' : ''} />)}</div><small>PREVIEW</small></div></div>
          <div className="member-card-actions"><button type="button" onClick={copyId}>Copy ID</button><button type="button" className="member-card-download" onClick={downloadCard}>Download card</button></div>
        </section>

        <section className="membership-usage" aria-labelledby="usage-title">
          <div className="membership-usage-heading"><h2 id="usage-title">Plan usage &amp; validity</h2><span>318 days left</span></div>
          <div className="membership-progress" role="progressbar" aria-label="Plan term elapsed" aria-valuemin={0} aria-valuemax={100} aria-valuenow={75}><span /></div>
          <p><strong>4 articles submitted</strong> this term ($3,400 in APCs waived).</p>
          <div className="membership-plan-actions"><Link href="/membership">Upgrade to 3 years</Link><Link href="/membership">Renew early</Link></div>
        </section>
      </div>

        <section className="membership-directory-settings" aria-labelledby="directory-profile-title">
        <div className="membership-author-profile"><img src="/images/avatar-marcus.jpg" alt="" /><div><h2 id="directory-profile-title">Public Directory Profile</h2><p>ETH Zurich · {publicProfile ? 'Visible in Membership Holders Directory' : 'Hidden from Membership Holders Directory'}</p></div></div>
        <label className="membership-public-toggle"><input type="checkbox" checked={publicProfile} onChange={event => { setPublicProfile(event.target.checked); setNotice('Directory visibility is not connected, so this preference was not saved.'); }} /><span>Show profile publicly</span></label>
      </section>
    </div>
  </AuthorPortalShell>;
}
