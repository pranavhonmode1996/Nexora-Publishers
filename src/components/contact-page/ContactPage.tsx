'use client';

import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import './ContactPage.scss';

const departments = [
  { icon: '✉', label: 'Email', value: 'editorial@scholara.org', href: 'mailto:editorial@scholara.org', response: 'Editorial · ~4h response', tone: 'teal' },
  { icon: '☎', label: 'Phone', value: '+1 (617) 555-0194', href: 'tel:+16175550194', response: 'Membership · ~6h response', tone: 'blue' },
  { icon: '⌖', label: 'Office', value: '245 Kendall Square, Cambridge, MA 02142', href: 'https://maps.google.com/?q=245+Kendall+Square+Cambridge+MA+02142', response: 'Billing · ~1 business day', tone: 'gold' },
  { icon: '☏', label: 'Chat', value: 'Chat on WhatsApp', href: 'https://wa.me/16175550194', response: 'Technical support · ~2h response', tone: 'green' },
];

export function ContactPage() {
  const [status, setStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusIsError, setStatusIsError] = useState(false);
  const [attachment, setAttachment] = useState<File | null>(null);
  const attachmentInput = useRef<HTMLInputElement>(null);

  const clearAttachment = () => {
    setAttachment(null);
    if (attachmentInput.current) attachmentInput.current.value = '';
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    if (attachment) {
      setStatusIsError(true);
      setStatus('Supporting file uploads are not available yet. Remove the file to submit your message.');
      return;
    }

    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form).entries());
    setSubmitting(true);
    setStatus('');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(result?.error || 'We could not save your message right now. Please try again.');

      form.reset();
      clearAttachment();
      setStatusIsError(false);
      setStatus('Thank you. Your message has been received.');
    } catch (error) {
      setStatusIsError(true);
      setStatus(error instanceof Error ? error.message : 'We could not save your message right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return <div className="contact-page">
    <header className="contact-heading"><p className="eyebrow">WE’RE HERE TO HELP</p><h1>Contact Scholara</h1><p>Reach our editorial, membership, billing, or technical support teams.</p></header>
    <div className="contact-layout">
      <section className="contact-form-card">
        <h2>Send us a message</h2>
        <p>Tell us how we can help and the right team will get back to you.</p>
        <form onSubmit={submit} aria-busy={submitting}>
          <label className="contact-honeypot" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
          <div className="contact-field-grid">
            <label>Full name<input name="name" autoComplete="name" required maxLength={100} placeholder="Your name" /></label>
            <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} placeholder="you@university.edu" /></label>
          </div>
          <div className="contact-field-grid">
            <label>Subject<select name="subject" defaultValue="Editorial Inquiry" required><option>Editorial Inquiry</option><option>Membership &amp; Institutional Quote</option><option>Billing &amp; Invoice</option><option>Technical Support</option></select></label>
            <label>Journal <span className="field-optional">(optional)</span><select name="journal" defaultValue=""><option value="">Select a journal…</option><option>Journal of Cancer Research Reviews</option><option>Cardiovascular Horizons</option><option>Applied Neural Engineering</option><option>Earth &amp; Climate Systems</option></select></label>
          </div>
          <label>Message<textarea name="message" rows={5} required minLength={10} maxLength={5000} placeholder="How can our team help?" /></label>
          <div className="contact-upload"><span className="contact-upload__icon" aria-hidden="true">↑</span><span><strong>Attach supporting file</strong><small>PDF, PNG, or DOCX · up to 10 MB</small>{attachment && <><small className="contact-file-name">Selected: {attachment.name}</small><button className="contact-file-remove" type="button" onClick={clearAttachment}>Remove file</button></>}</span><label className="contact-choose">Choose file<input ref={attachmentInput} type="file" name="attachment" accept=".pdf,.png,.docx,application/pdf,image/png,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event) => setAttachment(event.target.files?.[0] ?? null)} /></label></div>
          <label className="contact-consent"><input type="checkbox" required /><span>I agree to Scholara’s <Link href="/policies">Privacy Policy</Link> regarding inquiry correspondence.</span></label>
          <button className="contact-submit" type="submit" disabled={submitting}>{submitting ? 'Sending…' : 'Send message'} <span aria-hidden="true">→</span></button>
          {status && <p className="contact-status" role={statusIsError ? 'alert' : 'status'}>{status}</p>}
        </form>
      </section>
      <aside className="contact-aside">
        <section className="contact-details" aria-label="Contact information">{departments.map(item => <a className="contact-detail" href={item.href} key={item.label}><span className={`contact-detail__icon contact-detail__icon--${item.tone}`} aria-hidden="true">{item.icon}</span><span className="contact-detail__copy"><small>{item.label}</small><strong>{item.value}</strong><em>{item.response}</em></span><span className="contact-detail__arrow" aria-hidden="true">↗</span></a>)}</section>
        <section className="contact-map" aria-label="Cambridge Editorial Office map"><div className="contact-map__art" aria-hidden="true"><span className="map-water"/><span className="map-road map-road--one"/><span className="map-road map-road--two"/><span className="map-road map-road--three"/><span className="map-block map-block--one"/><span className="map-block map-block--two"/><span className="map-block map-block--three"/><span className="map-pin">⌖</span></div><div className="contact-map__caption"><span><strong>Cambridge Editorial Office</strong><small>245 Kendall Square, Cambridge, MA 02142</small></span><a href="https://maps.google.com/?q=245+Kendall+Square+Cambridge+MA+02142" target="_blank" rel="noreferrer">Open map ↗</a></div></section>
        <div className="response-times"><span className="response-times__dot"/><span><strong>Typical response times</strong><small>Editorial ~4h · Membership ~6h · Billing 1 business day · Technical ~2h</small></span></div>
      </aside>
    </div>
  </div>;
}
