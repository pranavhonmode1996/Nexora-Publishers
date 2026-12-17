'use client';

import { useState } from 'react';
import Link from 'next/link';
import './MembershipCheckout.scss';

type Plan = 'Individual' | 'Institutional';
const annualPrices: Record<Plan, number> = { Individual: 1490, Institutional: 6800 };
const discounts: Record<number, number> = { 1: 0, 2: 15, 3: 25 };

export function MembershipCheckout({ initialPlan = 'Individual', initialYears = 2 }: { initialPlan?: Plan; initialYears?: 1 | 2 | 3 }) {
  const [plan, setPlan] = useState<Plan>(initialPlan);
  const [years] = useState<1 | 2 | 3>(initialYears);
  const [name, setName] = useState('Prof. Marcus Vance');
  const [affiliation, setAffiliation] = useState('ETH Zurich');
  const [country, setCountry] = useState('Switzerland');
  const [journal, setJournal] = useState('J. Cancer Research Reviews');
  const [coupon, setCoupon] = useState('');
  const [notice, setNotice] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const basePrice = annualPrices[plan] * years;
  const amount = plan === 'Individual' && years === 2 ? 2530 : Math.round(basePrice * (1 - discounts[years] / 100));
  const price = { amount, base: basePrice, discount: basePrice - amount };

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.dataset.theme = next;
  };

  return <div className="checkout-page">
    <header className="checkout-header"><Link href="/membership" className="checkout-brand"><span aria-hidden="true">S</span>Scholara Checkout</Link><button className="checkout-theme" type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}><svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d={theme === 'dark' ? 'M12 3a1 1 0 0 1 1 1v1a1 1 0 1 1-2 0V4a1 1 0 0 1 1-1Zm0 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm0 3a1 1 0 0 1-1-1v-1a1 1 0 1 1 2 0v1a1 1 0 0 1-1 1Z' : 'M9.37 5.51a7 7 0 0 0 9.12 9.12A9 9 0 1 1 9.37 5.5Z'} /></svg></button></header>
    <main className="checkout-main">
      <nav className="checkout-stepper" aria-label="Checkout progress"><span className="is-complete">1. Plan</span><span className="is-current" aria-current="step">2. Details</span><span>3. Payment</span></nav>
      <div className="checkout-layout">
        <div className="checkout-form-column">
          <section className="checkout-card" aria-labelledby="checkout-plan-title"><h1 id="checkout-plan-title">Select plan &amp; term</h1><div className="checkout-plan-options" role="group" aria-label="Membership plan">{(['Individual', 'Institutional'] as const).map(item => { const itemBase = annualPrices[item] * years; const itemAmount = item === 'Individual' && years === 2 ? 2530 : Math.round(itemBase * (1 - discounts[years] / 100)); return <button key={item} type="button" aria-pressed={plan === item} className={plan === item ? 'is-selected' : ''} onClick={() => setPlan(item)}><strong>{item}</strong><span>{years} {years === 1 ? 'year' : 'years'} · ${itemAmount.toLocaleString()}</span></button>; })}</div><p className="checkout-plan-note">Membership term: {years} {years === 1 ? 'year' : 'years'}</p></section>
          <section className="checkout-card checkout-details-grid" aria-label="Membership details">
            <label className="checkout-field"><span>Full name</span><input autoComplete="name" required value={name} onChange={event => setName(event.target.value)} /></label>
            <label className="checkout-field"><span>Affiliation</span><input autoComplete="organization" required value={affiliation} onChange={event => setAffiliation(event.target.value)} /></label>
            <label className="checkout-field"><span>Country</span><select autoComplete="country-name" value={country} onChange={event => setCountry(event.target.value)}><option>Switzerland</option><option>United States</option><option>United Kingdom</option><option>Canada</option><option>India</option><option>Australia</option></select></label>
            <label className="checkout-field"><span>Primary journal</span><select value={journal} onChange={event => setJournal(event.target.value)}><option>J. Cancer Research Reviews</option><option>Cardiovascular Horizons &amp; Trials</option><option>Applied Neural Engineering</option><option>Earth &amp; Climate Systems</option></select></label>
          </section>
        </div>

        <aside className="checkout-summary" aria-labelledby="order-summary-title"><h2 id="order-summary-title">Order summary</h2><div className="checkout-price-row"><span>{plan} plan ({years} {years === 1 ? 'year' : 'years'})</span><span>${price.base.toLocaleString()}</span></div><div className="checkout-price-row checkout-discount"><span>{years > 1 ? 'Multi-year discount' : 'Discount'}</span><span>−${price.discount.toLocaleString()}</span></div><div className="checkout-coupon"><label className="visually-hidden" htmlFor="coupon-code">Coupon code</label><input id="coupon-code" value={coupon} onChange={event => setCoupon(event.target.value)} placeholder="Coupon code"/><button type="button" onClick={() => setNotice(coupon.trim() ? 'Coupon validation is not connected. No additional discount was applied.' : 'Enter a coupon code first.')}>Apply</button></div><div className="checkout-total"><span>Total</span><strong>${price.amount.toLocaleString()}</strong></div><button className="checkout-purchase" type="button" onClick={() => setNotice('Checkout is not connected yet. You have not been charged.')}>Continue to payment</button>{notice && <p className="checkout-notice" role="status">{notice}</p>}<p className="checkout-guarantee">14-day full refund guarantee if unused.</p></aside>
      </div>
    </main>
  </div>;
}
