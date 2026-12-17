'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import './RegisterPage.scss';

const journals = [
  'Journal of Cancer Research Reviews & Reports',
  'Cardiovascular Horizons & Trials',
  'Applied Neural Engineering',
  'Earth & Climate Systems',
];

const countries = ['Sweden', 'Switzerland', 'United States', 'Canada', 'United Kingdom', 'India', 'Australia'];

export function RegisterPage() {
  const [query, setQuery] = useState('');
  const [selectedJournal, setSelectedJournal] = useState(journals[0]);
  const [roles, setRoles] = useState({ reader: true, reviewer: true, journalPrivacy: true });
  const [interests, setInterests] = useState(['Liquid Biopsy', 'Immunotherapy']);
  const [interestInput, setInterestInput] = useState('');
  const [password, setPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const filteredJournals = useMemo(() => journals.filter(journal => journal.toLowerCase().includes(query.trim().toLowerCase())), [query]);
  const passwordStrength = password.length >= 12 && /[A-Z]/.test(password) && /\d/.test(password) && /[^A-Za-z0-9]/.test(password)
    ? 'Strong'
    : password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password)
      ? 'Good'
      : password.length > 0 ? 'Needs work' : 'Not set';

  const toggleRole = (key: keyof typeof roles) => setRoles(current => ({ ...current, [key]: !current[key] }));
  const addInterest = () => {
    const interest = interestInput.trim();
    if (interest && !interests.some(item => item.toLowerCase() === interest.toLowerCase())) setInterests(current => [...current, interest]);
    setInterestInput('');
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password !== repeatPassword) {
      setNotice('Your passwords do not match. Check both fields and try again.');
      return;
    }
    setNotice('Account registration is not connected yet. Your information was not sent.');
  };
  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
  };

  return <div className="register-page">
    <header className="register-header">
      <Link className="register-brand" href="/" aria-label="Scholara home">
        <span className="register-brand__mark" aria-hidden="true">S</span><span>Scholara</span>
      </Link>
      <button className="register-theme" type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
        <svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d={theme === 'dark' ? 'M12 3a1 1 0 0 1 1 1v1a1 1 0 1 1-2 0V4a1 1 0 0 1 1-1Zm0 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm0 3a1 1 0 0 1-1-1v-1a1 1 0 1 1 2 0v1a1 1 0 0 1-1 1ZM3 12a1 1 0 0 1 1-1h1a1 1 0 1 1 0 2H4a1 1 0 0 1-1-1Zm15 0a1 1 0 0 1 1-1h1a1 1 0 1 1 0 2h-1a1 1 0 0 1-1-1ZM5.64 4.22a1 1 0 0 1 1.42 0l.7.7a1 1 0 0 1-1.42 1.42l-.7-.7a1 1 0 0 1 0-1.42Zm10.6 10.6a1 1 0 0 1 1.42 0l.7.7a1 1 0 0 1-1.42 1.42l-.7-.7a1 1 0 0 1 0-1.42Zm1.42-10.6a1 1 0 0 1 0 1.42l-.7.7a1 1 0 0 1-1.42-1.42l.7-.7a1 1 0 0 1 1.42 0Zm-10.6 10.6a1 1 0 0 1 0 1.42l-.7.7a1 1 0 0 1-1.42-1.42l.7-.7a1 1 0 0 1 1.42 0Z' : 'M9.37 5.51a7 7 0 0 0 9.12 9.12A9 9 0 1 1 9.37 5.5Z'} /></svg>
      </button>
    </header>

    <main className="register-main">
      <form className="register-card" onSubmit={submit}>
        <div className="register-intro">
          <div className="register-progress" role="progressbar" aria-label="Registration progress" aria-valuemin={0} aria-valuemax={3} aria-valuenow={2}><span /></div>
          <h1>Create your Scholara account</h1>
          <p>Register once to submit manuscripts, review papers, or manage memberships.</p>
        </div>

        <section className="register-section" aria-labelledby="profile-title">
          <h2 id="profile-title">1. Profile</h2>
          <div className="register-fields">
            <label className="register-field"><span>Given name</span><input name="givenName" autoComplete="given-name" required placeholder="Elena" /></label>
            <label className="register-field"><span>Family name</span><input name="familyName" autoComplete="family-name" required placeholder="Rostova" /></label>
            <label className="register-field"><span>Affiliation</span><input name="affiliation" autoComplete="organization" required placeholder="Karolinska Institute" /></label>
            <label className="register-field"><span>Country</span><select name="country" autoComplete="country-name" defaultValue="Sweden" required>{countries.map(country => <option key={country}>{country}</option>)}</select></label>
          </div>
        </section>

        <section className="register-section" aria-labelledby="credentials-title">
          <h2 id="credentials-title">2. Login credentials</h2>
          <div className="register-fields">
            <label className="register-field"><span>Email</span><input name="email" type="email" autoComplete="email" required placeholder="elena@ki.se" /></label>
            <label className="register-field"><span>Username</span><input name="username" autoComplete="username" required minLength={3} placeholder="erostova" /></label>
            <div className="register-field register-password">
              <label htmlFor="register-password">Password</label>
              <input id="register-password" name="password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={event => setPassword(event.target.value)} aria-describedby="register-password-hint" placeholder="At least 8 characters" />
              <div className="password-strength" aria-live="polite"><span className={`password-strength__bar password-strength__bar--${passwordStrength.toLowerCase().replace(' ', '-')}`} /><span>{passwordStrength}</span></div>
              <small id="register-password-hint">Use 8 or more characters.</small>
            </div>
            <label className="register-field"><span>Repeat password</span><input name="repeatPassword" type="password" autoComplete="new-password" required minLength={8} value={repeatPassword} onChange={event => setRepeatPassword(event.target.value)} aria-invalid={repeatPassword.length > 0 && password !== repeatPassword} placeholder="Re-enter your password" /></label>
          </div>
        </section>

        <section className="register-section register-section--journals" aria-labelledby="journals-title">
          <h2 id="journals-title">3. Choose journals &amp; roles</h2>
          <label className="register-search"><svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d="M15.5 14h-.79l-.28-.27a6.5 6.5 0 1 0-.71.71l.27.28v.78l5 4.99L20.49 19l-4.99-5Zm-5 0A4.5 4.5 0 1 1 10.5 5a4.5 4.5 0 0 1 0 9Z" /></svg><span className="visually-hidden">Filter journals</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Filter journals..." /></label>
          <div className="register-journal-list" role="radiogroup" aria-label="Choose a journal">
            {filteredJournals.map(journal => <label className={`register-journal-option${selectedJournal === journal ? ' is-selected' : ''}`} key={journal}>
              <input type="radio" name="journal" value={journal} checked={selectedJournal === journal} onChange={() => setSelectedJournal(journal)} />
              <span>{journal}</span><span className="register-radio-indicator" aria-hidden="true">{selectedJournal === journal ? '✓' : ''}</span>
            </label>)}
            {filteredJournals.length === 0 && <p className="register-no-results">No journals match “{query}”. Try another search.</p>}
          </div>
          <div className="register-role-list">
            <label><input type="checkbox" checked={roles.reader} onChange={() => toggleRole('reader')} /> Reader</label>
            <label><input type="checkbox" checked={roles.reviewer} onChange={() => toggleRole('reviewer')} /> Reviewer</label>
            <label><input type="checkbox" checked={roles.journalPrivacy} onChange={() => toggleRole('journalPrivacy')} /> Journal privacy consent</label>
          </div>
          <div className="register-interests">
            <span className="register-interests__label">Subject interests:</span>
            <div className="register-interest-chips">{interests.map(interest => <span className="register-interest-chip" key={interest}>{interest}<button type="button" onClick={() => setInterests(current => current.filter(item => item !== interest))} aria-label={`Remove ${interest}`}>×</button></span>)}</div>
            <div className="register-interest-add">
              <label className="visually-hidden" htmlFor="interest-input">Add a subject interest</label><input id="interest-input" value={interestInput} onChange={event => setInterestInput(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); addInterest(); } }} placeholder="Add an interest" />
              <button type="button" onClick={addInterest} disabled={!interestInput.trim()}>Add</button>
            </div>
          </div>
        </section>

        <div className="register-consents">
          <label><input type="checkbox" name="notifications" defaultChecked /> Receive new issue &amp; Call for Papers notifications</label>
          <label><input type="checkbox" name="terms" required /> <span>I accept Scholara&apos;s <Link href="/policies">Terms of Service</Link> and <Link href="/policies">Privacy Policy</Link></span></label>
        </div>

        {notice && <p className="register-notice" role="status">{notice}</p>}
        <div className="register-actions">
          <p>Already registered? <Link href="/login">Login</Link></p>
          <button className="register-submit" type="submit">Create account <span aria-hidden="true">→</span></button>
        </div>
      </form>
    </main>
  </div>;
}
