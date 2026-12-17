'use client';

import { useState } from 'react';
import { AuthorPortalShell } from '@/components/author-portal/AuthorPortalShell';
import './InvoicesPayments.scss';

const invoices = [
  { id: 'INV-9088', article: 'Automated Histopathology Segmentation', amount: '$850', status: 'Due', tone: 'due', action: 'Pay now' },
  { id: 'INV-9041', article: 'Liquid Biopsy Panels in Stage I NSCLC', amount: '$0', status: 'Waived', tone: 'waived', action: 'Receipt' },
  { id: 'INV-8810', article: '2-Year Individual Plan', amount: '$2,530', status: 'Paid', tone: 'paid', action: 'Receipt' },
];
const methods = ['Card', 'Bank', 'PayPal'];

export function InvoicesPayments() {
  const [method, setMethod] = useState('Card');
  const [notice, setNotice] = useState('');

  return <AuthorPortalShell active="invoices" currentPage="Invoices & Payments">
    <div className="invoices-page">
      <h1>Invoices &amp; Payments</h1>
      <section className="invoice-summary" aria-label="Invoice totals">
        <article><span>Outstanding</span><strong className="invoice-total invoice-total--warning">$850</strong></article>
        <article><span>Paid total</span><strong className="invoice-total">$2,530</strong></article>
        <article><span>Membership-covered</span><strong className="invoice-total invoice-total--success">$3,400</strong></article>
      </section>

      <div className="invoice-layout">
        <section className="invoice-table-card" aria-label="Invoice history">
          <div className="invoice-table-wrap"><table><caption className="visually-hidden">Your Scholara invoices and payment status</caption><thead><tr><th scope="col">Invoice</th><th scope="col">Article</th><th scope="col">Amount</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead><tbody>{invoices.map(invoice => <tr key={invoice.id}><th scope="row">#{invoice.id}</th><td>{invoice.article}</td><td>{invoice.amount}</td><td><span className={`invoice-status invoice-status--${invoice.tone}`}>{invoice.status}</span></td><td><button type="button" className={invoice.status === 'Due' ? 'invoice-action invoice-action--pay' : 'invoice-action'} onClick={() => setNotice(invoice.status === 'Due' ? 'Payment processing is not connected yet. You have not been charged.' : `Receipt for invoice #${invoice.id} is not available in this preview.`)}>{invoice.action}</button></td></tr>)}</tbody></table></div>
          {notice && <p className="invoice-notice" role="status">{notice}</p>}
        </section>

        <aside className="invoice-payment-card" aria-labelledby="pay-invoice-title">
          <div className="invoice-payment-heading"><h2 id="pay-invoice-title">Pay Invoice #INV-9088</h2><strong>$850</strong></div>
          <div className="invoice-methods" role="group" aria-label="Payment method">{methods.map(item => <button type="button" key={item} aria-pressed={method === item} className={method === item ? 'is-selected' : ''} onClick={() => setMethod(item)}>{item}</button>)}</div>
          {method === 'Card' && <label className="invoice-payment-field"><span>Card number</span><input aria-label="Saved card ending in 4242" readOnly value="•••• •••• •••• 4242" /></label>}
          {method === 'Bank' && <div className="invoice-method-hint"><strong>Bank transfer</strong><span>Bank transfer instructions will be shown when payments are enabled.</span></div>}
          {method === 'PayPal' && <div className="invoice-method-hint"><strong>PayPal</strong><span>You&apos;ll be redirected to PayPal when payment processing is enabled.</span></div>}
          <p className="invoice-refund-note">Refunds are available within 14 days before final production typesetting.</p>
          <button className="invoice-pay-button" type="button" onClick={() => setNotice('Payment processing is not connected yet. You have not been charged.')}>Pay $850 now</button>
          {notice && <p className="invoice-notice" role="status">{notice}</p>}
        </aside>
      </div>
    </div>
  </AuthorPortalShell>;
}
