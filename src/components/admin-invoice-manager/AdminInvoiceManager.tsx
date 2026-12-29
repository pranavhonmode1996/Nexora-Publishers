'use client';

import { useMemo, useState } from 'react';
import type { AdminInvoice, AdminInvoiceAction } from '@/lib/data/admin-billing';
import './AdminInvoiceManager.scss';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const labels: Record<AdminInvoice['status'], string> = { DUE: 'Due', PAYMENT_REVIEW: 'Payment review', PAID: 'Paid', WAIVED: 'Waived', CANCELLED: 'Cancelled' };
type Filter = 'ALL' | AdminInvoice['status'];

function dateLabel(value: number) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).format(value);
}

export function AdminInvoiceManager({ initialInvoices }: { initialInvoices: AdminInvoice[] }) {
  const [invoices, setInvoices] = useState(initialInvoices);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [selectedId, setSelectedId] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [noticeIsError, setNoticeIsError] = useState(false);
  const visibleInvoices = useMemo(() => filter === 'ALL' ? invoices : invoices.filter((invoice) => invoice.status === filter), [filter, invoices]);
  const selected = invoices.find((invoice) => invoice.id === selectedId);
  const dueTotal = invoices.filter((invoice) => invoice.status === 'DUE' || invoice.status === 'PAYMENT_REVIEW').reduce((sum, invoice) => sum + invoice.amount, 0);
  const paidTotal = invoices.filter((invoice) => invoice.status === 'PAID').reduce((sum, invoice) => sum + invoice.amount, 0);
  const reviewCount = invoices.filter((invoice) => invoice.status === 'PAYMENT_REVIEW').length;

  const applyAction = async (action: AdminInvoiceAction) => {
    if (!selected || busy) return;
    if (action !== 'VERIFY_PAYMENT' && reason.trim().length < 10) {
      setNotice('Enter a reason with at least 10 characters.');
      setNoticeIsError(true);
      return;
    }
    setBusy(true);
    setNotice('');
    try {
      const response = await fetch(`/api/admin/invoices/${encodeURIComponent(selected.id)}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ action, reason: reason.trim() }),
      });
      const result = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(result?.error || 'Could not update this invoice.');
      const status: AdminInvoice['status'] = action === 'VERIFY_PAYMENT' ? 'PAID' : action === 'WAIVE' ? 'WAIVED' : 'DUE';
      setInvoices((current) => current.map((invoice) => invoice.id === selected.id ? { ...invoice, status } : invoice));
      setReason('');
      setNotice(action === 'VERIFY_PAYMENT' ? 'Payment verified and invoice marked paid.' : action === 'WAIVE' ? 'Invoice waived.' : 'Payment returned for correction; invoice is due again.');
      setNoticeIsError(false);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not update this invoice.');
      setNoticeIsError(true);
    } finally {
      setBusy(false);
    }
  };

  return <div className="admin-invoice-manager">
    <section className="admin-invoice-manager__summary" aria-label="Invoice totals">
      <article><span>Outstanding and review</span><strong>{money.format(dueTotal)}</strong></article>
      <article><span>Verified paid</span><strong>{money.format(paidTotal)}</strong></article>
      <article><span>Needs payment review</span><strong>{reviewCount}</strong></article>
    </section>
    <section className="admin-invoice-manager__list" aria-labelledby="admin-invoices-title">
      <div className="admin-invoice-manager__toolbar"><div><h2 id="admin-invoices-title">Firebase invoices</h2><p>Review manually reported payments and manage due invoices.</p></div><label><span className="visually-hidden">Filter invoices by status</span><select value={filter} onChange={(event) => setFilter(event.target.value as Filter)}><option value="ALL">All statuses</option><option value="DUE">Due</option><option value="PAYMENT_REVIEW">Payment review</option><option value="PAID">Paid</option><option value="WAIVED">Waived</option><option value="CANCELLED">Cancelled</option></select></label></div>
      {notice && <p className={`admin-invoice-manager__notice${noticeIsError ? ' is-error' : ''}`} role={noticeIsError ? 'alert' : 'status'}>{notice}</p>}
      <div className="admin-invoice-manager__table-wrap"><table><caption className="visually-hidden">Invoices and payment verification state</caption><thead><tr><th scope="col">Invoice and payer</th><th scope="col">Description</th><th scope="col">Amount</th><th scope="col">Status</th><th scope="col">Reference</th><th scope="col">Created</th><th scope="col">Review</th></tr></thead><tbody>
        {visibleInvoices.map((invoice) => <tr key={invoice.id}>
          <th scope="row"><strong>#{invoice.invoiceNumber}</strong><small>{invoice.payerName}</small><small>{invoice.email}</small></th>
          <td>{invoice.title}</td><td>{money.format(invoice.amount)}</td>
          <td><span className={`admin-invoice-manager__status is-${invoice.status.toLowerCase().replaceAll('_', '-')}`}>{labels[invoice.status]}</span></td>
          <td>{invoice.paymentReference ? <><strong>{invoice.paymentMethod.replaceAll('_', ' ')}</strong><small>{invoice.paymentReference}</small></> : '—'}</td>
          <td>{dateLabel(invoice.createdAt)}</td>
          <td><button type="button" onClick={() => { setSelectedId(invoice.id); setReason(''); setNotice(''); }}>{invoice.status === 'PAYMENT_REVIEW' ? 'Review' : 'Manage'}</button></td>
        </tr>)}
      </tbody></table></div>
      {!visibleInvoices.length && <p className="admin-invoice-manager__empty">No invoices match this status.</p>}
    </section>

    {selected && <section className="admin-invoice-manager__review" aria-labelledby="invoice-review-title">
      <div><span className="admin-invoice-manager__eyebrow">INVOICE REVIEW</span><h2 id="invoice-review-title">#{selected.invoiceNumber} · {selected.title}</h2><p>{selected.payerName}{selected.email ? ` · ${selected.email}` : ''} · {money.format(selected.amount)}</p>
        {selected.paymentReference && <p><strong>Reported {selected.paymentMethod.replaceAll('_', ' ').toLowerCase()} reference:</strong> {selected.paymentReference}</p>}
      </div>
      {(selected.status === 'PAYMENT_REVIEW' || selected.status === 'DUE') && <>
        <label className="admin-invoice-manager__reason"><span>{selected.status === 'PAYMENT_REVIEW' ? 'Review note (required to return payment)' : 'Waiver reason (required to waive invoice)'}</span><textarea rows={3} maxLength={300} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Add a reason for this billing decision." /></label>
        <div className="admin-invoice-manager__actions">
          {selected.status === 'PAYMENT_REVIEW' && <button type="button" disabled={busy} onClick={() => void applyAction('VERIFY_PAYMENT')}>{busy ? 'Saving…' : 'Verify payment'}</button>}
          {selected.status === 'PAYMENT_REVIEW' && <button type="button" className="is-secondary" disabled={busy || reason.trim().length < 10} onClick={() => void applyAction('RETURN_FOR_CORRECTION')}>Return for correction</button>}
          {selected.status === 'DUE' && <button type="button" className="is-secondary" disabled={busy || reason.trim().length < 10} onClick={() => void applyAction('WAIVE')}>Waive invoice</button>}
          <button type="button" className="is-quiet" disabled={busy} onClick={() => setSelectedId('')}>Close</button>
        </div>
      </>}
      {(selected.status === 'PAID' || selected.status === 'WAIVED' || selected.status === 'CANCELLED') && <div className="admin-invoice-manager__actions"><span>Current status: {labels[selected.status]}</span><button type="button" className="is-quiet" onClick={() => setSelectedId('')}>Close</button></div>}
    </section>}
  </div>;
}
