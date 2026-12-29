'use client';

import { useState } from 'react';
import { AuthorPortalShell } from '@/components/author-portal/AuthorPortalShell';
import type { AuthorInvoice } from '@/lib/data/billing';
import './InvoicesPayments.scss';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const statusLabels: Record<AuthorInvoice['status'], string> = {
  DUE: 'Due', PAYMENT_REVIEW: 'Payment review', PAID: 'Paid', WAIVED: 'Waived', CANCELLED: 'Cancelled',
};

export function InvoicesPayments({ initialInvoices }: { initialInvoices: AuthorInvoice[] }) {
  const [invoices, setInvoices] = useState(initialInvoices);
  const [selectedId, setSelectedId] = useState(initialInvoices.find((invoice) => invoice.status === 'DUE')?.id ?? '');
  const [method, setMethod] = useState<'BANK_TRANSFER' | 'OTHER'>('BANK_TRANSFER');
  const [reference, setReference] = useState('');
  const [notice, setNotice] = useState('');
  const [noticeIsError, setNoticeIsError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const selectedInvoice = invoices.find((invoice) => invoice.id === selectedId && invoice.status === 'DUE');
  const outstanding = invoices.filter((invoice) => invoice.status === 'DUE' || invoice.status === 'PAYMENT_REVIEW').reduce((total, invoice) => total + invoice.amount, 0);
  const paid = invoices.filter((invoice) => invoice.status === 'PAID').reduce((total, invoice) => total + invoice.amount, 0);
  const waived = invoices.filter((invoice) => invoice.status === 'WAIVED').reduce((total, invoice) => total + invoice.amount, 0);

  const submitPaymentReference = async () => {
    if (!selectedInvoice || !reference.trim() || submitting) return;
    setSubmitting(true);
    setNotice('');
    try {
      const response = await fetch(`/api/author/invoices/${encodeURIComponent(selectedInvoice.id)}/payment`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ method, reference: reference.trim() }),
      });
      const result = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(result?.error || 'We could not submit the payment reference. Please try again.');
      setInvoices((current) => current.map((invoice) => invoice.id === selectedInvoice.id ? { ...invoice, status: 'PAYMENT_REVIEW' } : invoice));
      setSelectedId('');
      setReference('');
      setNotice('Payment reference submitted for manual review. This does not mark the invoice as paid.');
      setNoticeIsError(false);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'We could not submit the payment reference. Please try again.');
      setNoticeIsError(true);
    } finally {
      setSubmitting(false);
    }
  };

  return <AuthorPortalShell active="invoices" currentPage="Invoices & Payments">
    <div className="invoices-page">
      <h1>Invoices &amp; Payments</h1>
      <section className="invoice-summary" aria-label="Invoice totals">
        <article><span>Outstanding / review</span><strong className="invoice-total invoice-total--warning">{money.format(outstanding)}</strong></article>
        <article><span>Paid total</span><strong className="invoice-total">{money.format(paid)}</strong></article>
        <article><span>Waived total</span><strong className="invoice-total invoice-total--success">{money.format(waived)}</strong></article>
      </section>

      <div className="invoice-layout">
        <section className="invoice-table-card" aria-label="Invoice history">
          <div className="invoice-table-wrap"><table><caption className="visually-hidden">Your Scholara invoices and payment status</caption><thead><tr><th scope="col">Invoice</th><th scope="col">Description</th><th scope="col">Amount</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead><tbody>
            {invoices.map((invoice) => <tr key={invoice.id}>
              <th scope="row">#{invoice.invoiceNumber}</th><td>{invoice.title}</td><td>{money.format(invoice.amount)}</td>
              <td><span className={`invoice-status invoice-status--${invoice.status.toLowerCase().replaceAll('_', '-')}`}>{statusLabels[invoice.status]}</span></td>
              <td>{invoice.status === 'DUE' ? <button type="button" className="invoice-action invoice-action--pay" onClick={() => { setSelectedId(invoice.id); setNotice(''); }}>Report transfer</button> : <span className="invoice-action-placeholder">—</span>}</td>
            </tr>)}
          </tbody></table></div>
          {invoices.length === 0 && <div className="invoice-empty"><strong>No invoices yet</strong><span>Membership and article invoices will appear here when they are issued.</span></div>}
        </section>

        <aside className="invoice-payment-card" aria-labelledby="pay-invoice-title">
          <div className="invoice-payment-heading"><h2 id="pay-invoice-title">Report an offline payment</h2>{selectedInvoice && <strong>{money.format(selectedInvoice.amount)}</strong>}</div>
          {selectedInvoice ? <>
            <p className="invoice-payment-copy">Invoice #{selectedInvoice.invoiceNumber}: {selectedInvoice.title}</p>
            <label className="invoice-payment-select"><span>Payment method</span><select value={method} onChange={(event) => setMethod(event.target.value as typeof method)}><option value="BANK_TRANSFER">Bank transfer</option><option value="OTHER">Other offline method</option></select></label>
            <label className="invoice-payment-field"><span>Transfer or receipt reference</span><input autoComplete="off" maxLength={100} value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Enter your payment reference" /></label>
            <p className="invoice-refund-note">Submitting a reference sends the invoice for manual verification. No payment is processed here.</p>
            <button className="invoice-pay-button" type="button" disabled={submitting || reference.trim().length < 3} onClick={() => void submitPaymentReference()}>{submitting ? 'Submitting…' : 'Submit for review'}</button>
          </> : <p className="invoice-payment-copy">Choose a due invoice to submit a bank transfer reference. Payment status changes only after manual verification.</p>}
          {notice && <p className={`invoice-notice${noticeIsError ? ' is-error' : ''}`} role={noticeIsError ? 'alert' : 'status'}>{notice}</p>}
        </aside>
      </div>
    </div>
  </AuthorPortalShell>;
}
