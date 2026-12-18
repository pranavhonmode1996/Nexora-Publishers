'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { sendVerificationEmail } from '@/lib/firebase/actions';
import { checkAuthAttempt } from '@/lib/firebase/auth-client';
import { getFirebaseAuth } from '@/lib/firebase/client';
import { signUpSchema, type SignUpValues } from '@/lib/validations/auth';
import './RegisterPage.scss';

const journals = [
  'Journal of Cancer Research Reviews & Reports',
  'Cardiovascular Horizons & Trials',
  'Applied Neural Engineering',
  'Earth & Climate Systems',
];

const countries = ['Sweden', 'Switzerland', 'United States', 'Canada', 'United Kingdom', 'India', 'Australia'];

function registrationError(error: unknown) {
  const code = (error as { code?: string })?.code;
  if (code === 'auth/email-already-in-use') return 'An account with this email already exists. Try signing in instead.';
  if (code === 'auth/weak-password') return 'Choose a stronger password with at least 8 characters, including uppercase, lowercase, and a number.';
  if (code === 'auth/too-many-requests') return 'Too many attempts. Wait a little while and try again.';
  return error instanceof Error ? error.message : 'We could not create your account. Please try again.';
}

export function RegisterPage() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [selectedJournal, setSelectedJournal] = useState(journals[0]);
  const [roles, setRoles] = useState({ reader: true, reviewer: false, journalPrivacy: true });
  const [interests, setInterests] = useState(['Liquid Biopsy', 'Immunotherapy']);
  const [interestInput, setInterestInput] = useState('');
  const [notice, setNotice] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const { register, handleSubmit, watch, setError, formState: { errors, isSubmitting } } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { givenName: '', familyName: '', email: '', username: '', affiliation: '', country: 'Sweden', password: '', repeatPassword: '', notifications: true, terms: false },
  });
  const password = watch('password', '');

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

  const submit = async (values: SignUpValues) => {
    setNotice('');
    const name = `${values.givenName.trim()} ${values.familyName.trim()}`.trim();

    try {
      const auth = getFirebaseAuth();
      await checkAuthAttempt(values.email, 'register');
      const credential = await createUserWithEmailAndPassword(auth, values.email, values.password);
      await updateProfile(credential.user, { displayName: name });

      let profilePending = false;
      try {
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({
            idToken: await credential.user.getIdToken(),
            name,
            username: values.username,
            affiliation: values.affiliation,
            country: values.country,
            selectedJournal,
            requestedRole: roles.reviewer ? 'REVIEWER' : 'AUTHOR',
            roles: [roles.reader ? 'reader' : null, roles.reviewer ? 'reviewer' : null].filter(Boolean),
            interests,
            issueNotifications: values.notifications ?? false,
            journalPrivacyConsent: roles.journalPrivacy,
            acceptedTerms: values.terms,
          }),
        });
        if (!response.ok) profilePending = true;
      } catch {
        profilePending = true;
      }

      await sendVerificationEmail(credential.user);
      router.push(profilePending ? '/verify-email-sent?profile=pending' : '/verify-email-sent');
    } catch (error) {
      if ((error as { code?: string })?.code === 'auth/email-already-in-use') {
        setError('email', { type: 'server', message: 'An account with this email already exists. Try signing in instead.' });
      } else {
        setNotice(registrationError(error));
      }
    }
  };

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
  };

  return <div className="register-page">
    <header className="register-header">
      <Link className="register-brand" href="/" aria-label="Scholara home"><span className="register-brand__mark" aria-hidden="true">S</span><span>Scholara</span></Link>
      <button className="register-theme" type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
        <svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d={theme === 'dark' ? 'M12 3a1 1 0 0 1 1 1v1a1 1 0 1 1-2 0V4a1 1 0 0 1 1-1Zm0 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm0 3a1 1 0 0 1-1-1v-1a1 1 0 1 1 2 0v1a1 1 0 0 1-1 1ZM3 12a1 1 0 0 1 1-1h1a1 1 0 1 1 0 2H4a1 1 0 0 1-1-1Zm15 0a1 1 0 0 1 1-1h1a1 1 0 1 1 0 2h-1a1 1 0 0 1-1-1Z' : 'M9.37 5.51a7 7 0 0 0 9.12 9.12A9 9 0 1 1 9.37 5.5Z'} /></svg>
      </button>
    </header>

    <main className="register-main">
      <form className="register-card" onSubmit={handleSubmit(submit)} noValidate>
        <div className="register-intro">
          <div className="register-progress" role="progressbar" aria-label="Registration progress" aria-valuemin={0} aria-valuemax={3} aria-valuenow={2}><span /></div>
          <h1>Create your Scholara account</h1>
          <p>Register once to submit manuscripts, review papers, or manage memberships.</p>
        </div>

        <section className="register-section" aria-labelledby="profile-title">
          <h2 id="profile-title">1. Profile</h2>
          <div className="register-fields">
            <label className="register-field"><span>Given name</span><input autoComplete="given-name" placeholder="Elena" aria-invalid={Boolean(errors.givenName)} {...register('givenName')} />{errors.givenName && <small className="auth-field-error">{errors.givenName.message}</small>}</label>
            <label className="register-field"><span>Family name</span><input autoComplete="family-name" placeholder="Rostova" aria-invalid={Boolean(errors.familyName)} {...register('familyName')} />{errors.familyName && <small className="auth-field-error">{errors.familyName.message}</small>}</label>
            <label className="register-field"><span>Affiliation</span><input autoComplete="organization" placeholder="Karolinska Institute" aria-invalid={Boolean(errors.affiliation)} {...register('affiliation')} />{errors.affiliation && <small className="auth-field-error">{errors.affiliation.message}</small>}</label>
            <label className="register-field"><span>Country</span><select autoComplete="country-name" aria-invalid={Boolean(errors.country)} {...register('country')}>{countries.map(country => <option key={country}>{country}</option>)}</select>{errors.country && <small className="auth-field-error">{errors.country.message}</small>}</label>
          </div>
        </section>

        <section className="register-section" aria-labelledby="credentials-title">
          <h2 id="credentials-title">2. Login credentials</h2>
          <div className="register-fields">
            <label className="register-field"><span>Email</span><input type="email" autoComplete="email" placeholder="elena@ki.se" aria-invalid={Boolean(errors.email)} {...register('email')} />{errors.email && <small className="auth-field-error">{errors.email.message}</small>}</label>
            <label className="register-field"><span>Username</span><input autoComplete="username" placeholder="erostova" aria-invalid={Boolean(errors.username)} {...register('username')} />{errors.username && <small className="auth-field-error">{errors.username.message}</small>}</label>
            <div className="register-field register-password">
              <label htmlFor="register-password">Password</label>
              <input id="register-password" type="password" autoComplete="new-password" aria-invalid={Boolean(errors.password)} aria-describedby="register-password-hint" placeholder="At least 8 characters" {...register('password')} />
              <div className="password-strength" aria-live="polite"><span className={`password-strength__bar password-strength__bar--${passwordStrength.toLowerCase().replace(' ', '-')}`} /><span>{passwordStrength}</span></div>
              <small id="register-password-hint">Use 8 or more characters.</small>
              {errors.password && <small className="auth-field-error">{errors.password.message}</small>}
            </div>
            <label className="register-field"><span>Repeat password</span><input type="password" autoComplete="new-password" aria-invalid={Boolean(errors.repeatPassword)} aria-describedby={errors.repeatPassword ? 'repeat-password-error' : undefined} placeholder="Re-enter your password" {...register('repeatPassword')} />{errors.repeatPassword && <small id="repeat-password-error" className="auth-field-error">{errors.repeatPassword.message}</small>}</label>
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
            <div className="register-interest-add"><label className="visually-hidden" htmlFor="interest-input">Add a subject interest</label><input id="interest-input" value={interestInput} onChange={event => setInterestInput(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); addInterest(); } }} placeholder="Add an interest" /><button type="button" onClick={addInterest} disabled={!interestInput.trim()}>Add</button></div>
          </div>
        </section>

        <div className="register-consents">
          <label><input type="checkbox" defaultChecked {...register('notifications')} /> Receive new issue &amp; Call for Papers notifications</label>
          <label><input type="checkbox" aria-invalid={Boolean(errors.terms)} {...register('terms')} /> <span>I accept Scholara&apos;s <Link href="/policies">Terms of Service</Link> and <Link href="/policies">Privacy Policy</Link></span></label>
          {errors.terms && <small className="auth-field-error">{errors.terms.message}</small>}
        </div>

        {notice && <p className="register-notice register-notice--error" role="alert">{notice}</p>}
        <div className="register-actions"><p>Already registered? <Link href="/login">Login</Link></p><button className="register-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Creating account…' : <>Create account <span aria-hidden="true">→</span></>}</button></div>
      </form>
    </main>
  </div>;
}
