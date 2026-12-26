'use client';

import { useState } from 'react';
import Link from 'next/link';
import './MembershipCheckout.scss';

type Plan = 'Individual' | 'Institutional';
type Years = 1 | 2 | 3;
type CheckoutProfile = { name: string; affiliation: string; country: string; journal: string };

const annualPrices: Record<Plan, number> = { Individual: 1490, Institutional: 6800 };
const discounts: Record<Years, number> = { 1: 0, 2: 15, 3: 25 };

function getQuote(plan: Plan, years: Years) {
  const base = annualPrices[plan] * years;
  const amount = plan === 'Individual' && years === 2 ? 2530 : Math.round(base * (1 - discounts[years] / 100));
  return { base, amount, discount: base - amount };
}

export function MembershipCheckout({
  initialPlan = 'Individual',
  initialYears = 2,
  initialProfile,
}: {
  initialPlan?: Plan;
  initialYears?: Years;
  initialProfile: CheckoutProfile;
}) {
  const [plan, setPlan] = useState<Plan>(initialPlan);
  const [years, setYears] = useState<Years>(initialYears);
  const [name, setName] = useState(initialProfile.name);
  const [affiliation, setAffiliation] = useState(initialProfile.affiliation);
  const [country, setCountry] = useState(initialProfile.country);
  const [journal, setJournal] = useState(initialProfile.journal);
  const [notice, setNotice] = useState('');
  const [noticeIsError, setNoticeIsError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [applicationId, setApplicationId] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const price = getQuote(plan, years);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.dataset.theme = next;
  };

  const submitApplication = async () => {
    if (submitting || applicationId) return;
    setSubmitting(true);
    setNotice('');
    try {
      const response = await fetch('/api/membership/applications', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ plan, years, name, affiliation, country, journal }),
      });
      const result = await response.json().catch(() => null) as { error?: string; applicationId?: string } | null;
      if (!response.ok) throw new Error(result?.error || 'We could not save your membership request. Please try again.');
      setApplicationId(result?.applicationId ?? '');
      setNotice('Your membership request is saved and awaiting payment review. No payment was collected.');
      setNoticeIsError(false);
    } catch (error) {
      setNoticeIsError(true);
      setNotice(error instanceof Error ? error.message : 'We could not save your membership request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return <div className="checkout-page">
    <header className="checkout-header"><Link href="/membership" className="checkout-brand"><span aria-hidden="true">S</span>Scholara Membership</Link><button className="checkout-theme" type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}><svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d={theme === 'dark' ? 'M12 3a1 1 0 0 1 1 1v1a1 1 0 1 1-2 0V4a1 1 0 0 1 1-1Zm0 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm0 3a1 1 0 0 1-1-1v-1a1 1 0 1 1 2 0v1a1 1 0 0 1-1 1Z' : 'M9.37 5.51a7 7 0 0 0 9.12 9.12A9 9 0 1 1 9.37 5.5Z'} /></svg></button></header>
    <main className="checkout-main">
      <nav className="checkout-stepper" aria-label="Membership request progress"><span className="is-complete">1. Plan</span><span className="is-complete">2. Details</span><span className="is-current" aria-current="step">3. Request</span></nav>
      <div className="checkout-layout">
        <div className="checkout-form-column">
          <section className="checkout-card" aria-labelledby="checkout-plan-title">
            <h1 id="checkout-plan-title">Select plan &amp; term</h1>
            <div className="checkout-plan-options" role="group" aria-label="Membership plan">{(['Individual', 'Institutional'] as const).map(item => { const itemPrice = getQuote(item, years); return <button key={item} type="button" aria-pressed={plan === item} className={plan === item ? 'is-selected' : ''} onClick={() => setPlan(item)}><strong>{item}</strong><span>{years} {years === 1 ? 'year' : 'years'} · ${itemPrice.amount.toLocaleString()}</span></button>; })}</div>
            <fieldset className="checkout-term-options"><legend>Membership term</legend>{([1, 2, 3] as const).map(term => <button key={term} type="button" aria-pressed={years === term} className={years === term ? 'is-selected' : ''} onClick={() => setYears(term)}>{term} {term === 1 ? 'year' : 'years'}</button>)}</fieldset>
          </section>
          <section className="checkout-card checkout-details-grid" aria-label="Membership details">
            <label className="checkout-field"><span>Full name</span><input autoComplete="name" required maxLength={100} value={name} onChange={event => setName(event.target.value)} /></label>
            <label className="checkout-field"><span>Affiliation</span><input autoComplete="organization" required maxLength={160} value={affiliation} onChange={event => setAffiliation(event.target.value)} /></label>
            <label className="checkout-field"><span>Country</span><select autoComplete="country-name" value={country} onChange={event => setCountry(event.target.value)}><option>Sweden</option><option>Switzerland</option><option>United States</option><option>United Kingdom</option><option>Canada</option><option>India</option><option>Australia</option></select></label>
            <label className="checkout-field"><span>Primary journal</span><select value={journal} onChange={event => setJournal(event.target.value)}><option>J. Cancer Research Reviews</option><option>Journal of Cancer Research Reviews &amp; Reports</option><option>Cardiovascular Horizons &amp; Trials</option><option>Applied Neural Engineering</option><option>Earth &amp; Climate Systems</option></select></label>
          </section>
        </div>
        <aside className="checkout-summary" aria-labelledby="order-summary-title">
          <h2 id="order-summary-title">Membership request summary</h2>
          <div className="checkout-price-row"><span>{plan} plan ({years} {years === 1 ? 'year' : 'years'})</span><span>${price.base.toLocaleString()}</span></div>
          <div className="checkout-price-row checkout-discount"><span>Multi-year discount</span><span>−${price.discount.toLocaleString()}</span></div>
          <div className="checkout-total"><span>Quoted total (USD)</span><strong>${price.amount.toLocaleString()}</strong></div>
          <button className="checkout-purchase" type="button" disabled={submitting || Boolean(applicationId) || !name.trim() || !affiliation.trim()} onClick={() => void submitApplication()}>{submitting ? 'Saving request…' : applicationId ? 'Request submitted' : 'Submit membership request'}</button>
          {notice && <p className={`checkout-notice${noticeIsError ? ' is-error' : ''}`} role={noticeIsError ? 'alert' : 'status'}>{notice}{applicationId && <><br />Request ID: <strong>{applicationId}</strong></>}</p>}
          <p className="checkout-guarantee">Submitting records your request in Firebase. Payment must be reviewed separately; this step does not charge you.</p>
        </aside>
      </div>
    </main>
  </div>;
}
