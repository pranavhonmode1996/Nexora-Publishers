'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { confirmPasswordReset, verifyPasswordResetCode } from 'firebase/auth';
import { requestPasswordReset } from '@/lib/firebase/actions';
import { getFirebaseAuth } from '@/lib/firebase/client';
import './PasswordRecoveryPage.scss';

export function PasswordRecoveryPage() {
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [requestNotice, setRequestNotice] = useState('');
  const [resendNotice, setResendNotice] = useState('');
  const [passwordNotice, setPasswordNotice] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetReady, setResetReady] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const strength = newPassword.length >= 12 && /[A-Z]/.test(newPassword) && /\d/.test(newPassword) && /[^A-Za-z0-9]/.test(newPassword)
    ? 'Strong'
    : newPassword.length >= 8 && /[A-Za-z]/.test(newPassword) && /\d/.test(newPassword)
      ? 'Good'
      : newPassword.length > 0 ? 'Needs work' : 'Not set';

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
  };
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('oobCode');
    if (params.get('mode') !== 'resetPassword' || !code) return;
    setResetCode(code);
    verifyPasswordResetCode(getFirebaseAuth(), code)
      .then((verifiedEmail) => { setEmail(verifiedEmail); setResetReady(true); })
      .catch(() => setPasswordNotice('This reset link is invalid or expired. Request a new password reset email.'));
  }, []);

  const requestReset = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRequestNotice('');
    try {
      await requestPasswordReset(email);
      setRequestNotice('If an account matches this email, Firebase will send a password reset link shortly.');
    } catch {
      setRequestNotice('We could not request a reset right now. Check the email and try again shortly.');
    }
  };
  const resendLink = async () => {
    setResendNotice('');
    try {
      await requestPasswordReset(email);
      setResendNotice('If an account matches this email, a new reset link has been sent.');
    } catch {
      setResendNotice('We could not resend the link right now. Try again shortly.');
    }
  };
  const updatePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!resetReady || !resetCode) {
      setPasswordNotice('Open a valid reset link from your email before choosing a new password.');
      return;
    }
    if (newPassword.length < 8 || !/[a-z]/.test(newPassword) || !/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setPasswordNotice('Use at least 8 characters, including uppercase, lowercase, and a number.');
      return;
    }
    if (newPassword !== repeatPassword) {
      setPasswordNotice('The passwords do not match. Check both fields and try again.');
      return;
    }
    try {
      await confirmPasswordReset(getFirebaseAuth(), resetCode, newPassword);
      setPasswordNotice('Your password has been updated. You can now sign in.');
      setResetReady(false);
      setResetCode('');
    } catch {
      setPasswordNotice('This reset link is invalid or expired. Request a new password reset email.');
    }
  };

  return <div className="recovery-page">
    <header className="recovery-header">
      <Link className="recovery-brand" href="/" aria-label="Scholara home"><span aria-hidden="true">S</span>Scholara</Link>
      <button className="recovery-theme" type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
        <svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d={theme === 'dark' ? 'M12 3a1 1 0 0 1 1 1v1a1 1 0 1 1-2 0V4a1 1 0 0 1 1-1Zm0 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm0 3a1 1 0 0 1-1-1v-1a1 1 0 1 1 2 0v1a1 1 0 0 1-1 1ZM3 12a1 1 0 0 1 1-1h1a1 1 0 1 1 0 2H4a1 1 0 0 1-1-1Zm15 0a1 1 0 0 1 1-1h1a1 1 0 1 1 0 2h-1a1 1 0 0 1-1-1Z' : 'M9.37 5.51a7 7 0 0 0 9.12 9.12A9 9 0 1 1 9.37 5.5Z'} /></svg>
      </button>
    </header>

    <main className="recovery-main">
      <div className="recovery-heading"><h1>Password recovery &amp; verification flow</h1><p>Three steps to recover access to your Scholara account.</p></div>
      <div className="recovery-steps">
        <section className="recovery-card" aria-labelledby="reset-heading">
          <div className="recovery-card__content">
            <span className="recovery-step-label">1. Request reset</span>
            <h2 id="reset-heading">Forgot password?</h2>
            <p>Enter the email associated with your Scholara account and we&apos;ll send a reset link.</p>
            <form className="recovery-form" onSubmit={requestReset}>
              <label htmlFor="recovery-email">Email address</label>
              <input id="recovery-email" name="email" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="you@university.edu" />
              <button className="recovery-primary" type="submit">Send reset link</button>
              {requestNotice && <p className="recovery-notice" role="status">{requestNotice}</p>}
            </form>
          </div>
          <p className="recovery-back">Remembered your password? <Link href="/login">Log in</Link></p>
        </section>

        <section className="recovery-card recovery-card--center" aria-labelledby="verify-heading">
          <div className="recovery-card__content recovery-verify-content">
            <span className="recovery-step-label">2. Verification</span>
            <div className="recovery-mail-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Zm0 4-8 5L4 8V6l8 5 8-5v2Z" /></svg></div>
            <h2 id="verify-heading">Check your email</h2>
            <p>We sent a link to <strong>{email || 'your email address'}</strong>. Resend available in <span className="recovery-countdown">00:42</span>.</p>
            {resendNotice && <p className="recovery-notice" role="status">{resendNotice}</p>}
          </div>
          <div className="recovery-card__actions">
            <a className="recovery-primary" href={email ? `mailto:${email}` : 'mailto:'} aria-label="Open your email app">Open email app</a>
            <button className="recovery-secondary" type="button" onClick={resendLink}>Resend link</button>
          </div>
        </section>

        <section className="recovery-card" aria-labelledby="new-password-heading">
          <div className="recovery-card__content">
            <span className="recovery-step-label recovery-step-label--success">3. Set new password</span>
            <h2 id="new-password-heading">Set new password</h2>
            <form className="recovery-form recovery-form--password" onSubmit={updatePassword}>
              <label htmlFor="new-password">New password</label>
              <input id="new-password" name="newPassword" type="password" autoComplete="new-password" required minLength={8} value={newPassword} onChange={event => setNewPassword(event.target.value)} aria-describedby="recovery-password-hint" placeholder="At least 8 characters" />
              <div className="recovery-strength" aria-live="polite"><span className={`recovery-strength__bar recovery-strength__bar--${strength.toLowerCase().replace(' ', '-')}`} /><strong>{strength}</strong></div>
              <small id="recovery-password-hint">Use 8 or more characters.</small>
              <label htmlFor="repeat-new-password">Repeat password</label>
              <input id="repeat-new-password" name="repeatPassword" type="password" autoComplete="new-password" required minLength={8} value={repeatPassword} onChange={event => setRepeatPassword(event.target.value)} aria-invalid={repeatPassword.length > 0 && newPassword !== repeatPassword} placeholder="Re-enter your password" />
              <button className="recovery-primary" type="submit" disabled={!resetReady}>Update password</button>
              {passwordNotice && <p className="recovery-notice" role="status">{passwordNotice}</p>}
            </form>
          </div>
          <Link className="recovery-login-link" href="/login">Go to login <span aria-hidden="true">→</span></Link>
        </section>
      </div>
    </main>
  </div>;
}
