'use client';

import { useMemo, useState } from 'react';
import type { AdminMembershipApplication, MembershipApplicationStatus } from '@/lib/data/admin-memberships';
import './AdminMembershipManager.scss';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const statusLabels: Record<MembershipApplicationStatus, string> = {
  PENDING_PAYMENT: 'Pending payment', PAYMENT_VERIFIED: 'Payment verified', PAYMENT_WAIVED: 'Payment waived', ACTIVE: 'Active', REJECTED: 'Rejected',
};
type Filter = 'ALL' | MembershipApplicationStatus;

export function AdminMembershipManager({ initialApplications }: { initialApplications: AdminMembershipApplication[] }) {
  const [applications, setApplications] = useState(initialApplications);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [selectedId, setSelectedId] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [noticeIsError, setNoticeIsError] = useState(false);
  const selected = applications.find((application) => application.id === selectedId);
  const visibleApplications = useMemo(() => filter === 'ALL' ? applications : applications.filter((application) => application.status === filter), [applications, filter]);
  const pending = applications.filter((application) => application.status === 'PAYMENT_VERIFIED' || application.status === 'PAYMENT_WAIVED').length;
  const active = applications.filter((application) => application.status === 'ACTIVE').length;

  const review = async (action: 'APPROVE' | 'REJECT') => {
    if (!selected || busy) return;
    if (action === 'REJECT' && reason.trim().length < 10) {
      setNotice('Enter a reason with at least 10 characters.');
      setNoticeIsError(true);
      return;
    }
    setBusy(true);
    setNotice('');
    try {
      const response = await fetch(`/api/admin/memberships/${encodeURIComponent(selected.id)}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ action, reason: reason.trim() }),
      });
      const result = await response.json().catch(() => null) as { error?: string; membershipId?: string } | null;
      if (!response.ok) throw new Error(result?.error || 'Could not update this membership application.');
      const status: MembershipApplicationStatus = action === 'APPROVE' ? 'ACTIVE' : 'REJECTED';
      setApplications((current) => current.map((application) => application.id === selected.id ? { ...application, status, membershipId: result?.membershipId ?? application.membershipId } : application));
      setReason('');
      setNotice(action === 'APPROVE' ? `Membership activated. Member ID: ${result?.membershipId || 'assigned'}.` : 'Membership application rejected.');
      setNoticeIsError(false);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not update this membership application.');
      setNoticeIsError(true);
    } finally {
      setBusy(false);
    }
  };

  return <div className="admin-membership-manager">
    <section className="admin-membership-manager__summary" aria-label="Membership application totals">
      <article><span>Ready for approval</span><strong>{pending}</strong></article>
      <article><span>Active memberships</span><strong>{active}</strong></article>
      <article><span>Total applications</span><strong>{applications.length}</strong></article>
    </section>
    <section className="admin-membership-manager__list" aria-labelledby="admin-membership-title">
      <div className="admin-membership-manager__toolbar"><div><h2 id="admin-membership-title">Firebase membership applications</h2><p>Only payment-verified or waived applications can be activated.</p></div><label><span className="visually-hidden">Filter membership applications</span><select value={filter} onChange={(event) => setFilter(event.target.value as Filter)}><option value="ALL">All applications</option><option value="PENDING_PAYMENT">Pending payment</option><option value="PAYMENT_VERIFIED">Payment verified</option><option value="PAYMENT_WAIVED">Payment waived</option><option value="ACTIVE">Active</option><option value="REJECTED">Rejected</option></select></label></div>
      {notice && <p className={`admin-membership-manager__notice${noticeIsError ? ' is-error' : ''}`} role={noticeIsError ? 'alert' : 'status'}>{notice}</p>}
      <div className="admin-membership-manager__table-wrap"><table><caption className="visually-hidden">Membership applications saved in Firebase</caption><thead><tr><th scope="col">Applicant</th><th scope="col">Plan</th><th scope="col">Journal</th><th scope="col">Quote</th><th scope="col">Payment</th><th scope="col">Status</th><th scope="col">Review</th></tr></thead><tbody>
        {visibleApplications.map((application) => <tr key={application.id}>
          <th scope="row"><strong>{application.name}</strong><small>{application.email}</small><small>{application.affiliation} · {application.country}</small></th>
          <td>{application.years}-year {application.plan}</td><td>{application.journal}</td><td>{money.format(application.amountDue)}</td><td>{application.paymentStatus.replaceAll('_', ' ')}</td>
          <td><span className={`admin-membership-manager__status is-${application.status.toLowerCase().replaceAll('_', '-')}`}>{statusLabels[application.status]}</span></td>
          <td><button type="button" onClick={() => { setSelectedId(application.id); setReason(''); setNotice(''); }}>Review</button></td>
        </tr>)}
      </tbody></table></div>
      {!visibleApplications.length && <p className="admin-membership-manager__empty">No applications match this status.</p>}
    </section>

    {selected && <section className="admin-membership-manager__review" aria-labelledby="membership-review-title">
      <div><span className="admin-membership-manager__eyebrow">APPLICATION REVIEW</span><h2 id="membership-review-title">{selected.name} · {selected.years}-year {selected.plan}</h2><p>{selected.affiliation} · {selected.country} · {selected.journal}</p><p>{selected.email} · {money.format(selected.amountDue)} · Payment: {selected.paymentStatus.replaceAll('_', ' ')}</p>{selected.membershipId && <p><strong>Member ID:</strong> {selected.membershipId}</p>}</div>
      {(selected.status === 'PAYMENT_VERIFIED' || selected.status === 'PAYMENT_WAIVED') && <div className="admin-membership-manager__actions"><button type="button" disabled={busy} onClick={() => void review('APPROVE')}>{busy ? 'Saving…' : 'Approve and activate'}</button><button type="button" className="is-secondary" disabled>Rejection is unavailable after payment verification</button><button type="button" className="is-quiet" disabled={busy} onClick={() => setSelectedId('')}>Close</button></div>}
      {(selected.status === 'PENDING_PAYMENT' || selected.status === 'PAYMENT_WAIVED') && <><label className="admin-membership-manager__reason"><span>Reason for rejection</span><textarea rows={3} maxLength={300} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Explain why this application is being rejected." /></label><div className="admin-membership-manager__actions"><button type="button" className="is-secondary" disabled={busy || reason.trim().length < 10} onClick={() => void review('REJECT')}>Reject application</button><button type="button" className="is-quiet" disabled={busy} onClick={() => setSelectedId('')}>Close</button></div></>}
      {(selected.status === 'ACTIVE' || selected.status === 'REJECTED') && <div className="admin-membership-manager__actions"><span>Current status: {statusLabels[selected.status]}</span><button type="button" className="is-quiet" onClick={() => setSelectedId('')}>Close</button></div>}
    </section>}
  </div>;
}
