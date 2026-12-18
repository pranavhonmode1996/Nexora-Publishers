'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  type ForgotPasswordValues,
  type ResetPasswordValues,
} from '@/lib/validations/auth';
import './PasswordRecoveryPage.scss';

const GENERIC_RESET_MESSAGE = "If an account exists for this email, we've sent a reset link.";

async function readError(response: Response, fallback: string) {
  const body = await response.json().catch(() => null) as { error?: string; message?: string } | null;
  return body?.error || body?.message || fallback;
}

export function PasswordRecoveryPage() {
  const router = useRouter();
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [requestNotice, setRequestNotice] = useState('');
  const [resendNotice, setResendNotice] = useState('');
  const [passwordNotice, setPasswordNotice] = useState('');
  const [sentEmail, setSentEmail] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);
  const [resetReady, setResetReady] = useState(false);
  const [validatingCode, setValidatingCode] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [passwordUpdated, setPasswordUpdated] = useState(false);

  const requestForm = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });
  const resetForm = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token: '', email: '', password: '', confirmPassword: '' },
  });
  const { register: registerEmail, handleSubmit: submitRequest, formState: { errors: requestErrors, isSubmitting: requesting } } = requestForm;
  const { register: registerReset, handleSubmit: submitReset, setValue, formState: { errors: resetErrors, isSubmitting: resetting } } = resetForm;
  const newPassword = resetForm.watch('password');
  const strength = newPassword.length >= 12 && /[A-Z]/.test(newPassword) && /\d/.test(newPassword) && /[^A-Za-z0-9]/.test(newPassword)
    ? 'Strong'
    : newPassword.length >= 8 && /[A-Za-z]/.test(newPassword) && /\d/.test(newPassword)
      ? 'Good'
      : newPassword.length > 0 ? 'Needs work' : 'Not set';
  const cooldownLabel = `${String(Math.floor(cooldown / 60)).padStart(2, '0')}:${String(cooldown % 60).padStart(2, '0')}`;

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
  };

  const beginCooldown = useCallback((seconds = 60) => setCooldown(seconds), []);

  useEffect(() => {
    if (!cooldown) return;
    const timer = window.setTimeout(() => setCooldown((remaining) => Math.max(0, remaining - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token') || params.get('oobCode');
    const mode = params.get('mode');
    const email = params.get('email')?.trim().toLowerCase() || '';
    if (!token || (mode && mode !== 'resetPassword')) {
      setPasswordNotice('This reset link is invalid or expired. Request a new password reset email.');
      return;
    }

    let cancelled = false;
    setValidatingCode(true);
    const query = new URLSearchParams({ token });
    if (email) query.set('email', email);
    fetch(`/api/auth/reset-password/validate?${query.toString()}`, { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json().catch(() => null) as { valid?: boolean; email?: string } | null;
        if (cancelled) return;
        if (!response.ok || !result?.valid || !result.email) {
          setPasswordNotice('This reset link is invalid or expired. Request a new password reset email.');
          return;
        }
        setValue('token', token, { shouldValidate: true });
        setValue('email', result.email.trim().toLowerCase(), { shouldValidate: true });
        setResetReady(true);
      })
      .catch(() => {
        if (!cancelled) setPasswordNotice('We could not verify this reset link. Check your connection or request a new link.');
      })
      .finally(() => { if (!cancelled) setValidatingCode(false); });

    return () => { cancelled = true; };
  }, [setValue]);

  const sendResetLink = async (email: string) => {
    const response = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ email }),
    });
    if (!response.ok && response.status !== 429) {
      throw new Error(await readError(response, 'We could not request a reset right now. Try again shortly.'));
    }
    return Number(response.headers.get('Retry-After')) || 60;
  };

  const requestReset = async ({ email }: ForgotPasswordValues) => {
    setRequestNotice('');
    setResendNotice('');
    try {
      const wait = await sendResetLink(email);
      setSentEmail(email);
      setRequestNotice(GENERIC_RESET_MESSAGE);
      beginCooldown(wait);
    } catch (error) {
      setRequestNotice(error instanceof Error ? error.message : 'We could not request a reset right now. Try again shortly.');
    }
  };

  const resendLink = async () => {
    if (!sentEmail || cooldown > 0 || requesting || resending) return;
    setResendNotice('');
    setResending(true);
    try {
      const wait = await sendResetLink(sentEmail);
      setResendNotice(GENERIC_RESET_MESSAGE);
      beginCooldown(wait);
    } catch (error) {
      setResendNotice(error instanceof Error ? error.message : 'We could not resend the link right now. Try again shortly.');
    } finally {
      setResending(false);
    }
  };

  const updatePassword = async (values: ResetPasswordValues) => {
    setPasswordNotice('');
    const response = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(values),
    });
    if (!response.ok) {
      setPasswordNotice(await readError(response, 'We could not update your password right now. Try again shortly.'));
      return;
    }

    setPasswordUpdated(true);
    setResetReady(false);
    setPasswordNotice('Password updated. Redirecting you to sign in…');
    window.setTimeout(() => router.replace('/login'), 2000);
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
            <form className="recovery-form" onSubmit={submitRequest(requestReset)} noValidate>
              <label htmlFor="recovery-email">Email address</label>
              <input id="recovery-email" type="email" autoComplete="email" placeholder="you@university.edu" aria-invalid={Boolean(requestErrors.email)} aria-describedby={requestErrors.email ? 'recovery-email-error' : undefined} {...registerEmail('email')} />
              {requestErrors.email && <small id="recovery-email-error" className="recovery-field-error">{requestErrors.email.message}</small>}
              <button className="recovery-primary" type="submit" disabled={requesting}>
                {requesting ? <><span className="recovery-spinner" aria-hidden="true" />Sending…</> : 'Send reset link'}
              </button>
              {requestNotice && <p className="recovery-notice" role={requestNotice.startsWith('If an account') ? 'status' : 'alert'}>{requestNotice}</p>}
            </form>
          </div>
          <p className="recovery-back">Remembered your password? <Link href="/login">Log in</Link></p>
        </section>

        <section className="recovery-card recovery-card--center" aria-labelledby="verify-heading">
          <div className="recovery-card__content recovery-verify-content">
            <span className="recovery-step-label">2. Verification</span>
            <div className="recovery-mail-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Zm0 4-8 5L4 8V6l8 5 8-5v2Z" /></svg></div>
            <h2 id="verify-heading">Check your email</h2>
            <p>We sent a link to <strong>{sentEmail || 'your email address'}</strong>. {cooldown > 0 ? <>Resend available in <span className="recovery-countdown">{cooldownLabel}</span>.</> : 'You can request another reset link.'}</p>
            {resendNotice && <p className="recovery-notice" role="status">{resendNotice}</p>}
          </div>
          <div className="recovery-card__actions">
            <a className="recovery-primary" href={sentEmail ? `mailto:${sentEmail}` : 'mailto:'} aria-label="Open your email app">Open email app</a>
            <button className="recovery-secondary" type="button" onClick={resendLink} disabled={!sentEmail || cooldown > 0 || requesting || resending}>
              {resending ? 'Sending…' : cooldown > 0 ? `Resend in ${cooldownLabel}` : 'Resend link'}
            </button>
          </div>
        </section>

        <section className="recovery-card" aria-labelledby="new-password-heading">
          <div className="recovery-card__content">
            <span className="recovery-step-label recovery-step-label--success">3. Set new password</span>
            <h2 id="new-password-heading">Set new password</h2>
            <form className="recovery-form recovery-form--password" onSubmit={submitReset(updatePassword)} noValidate>
              <label htmlFor="new-password">New password</label>
              <div className="recovery-password-field"><input id="new-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" aria-invalid={Boolean(resetErrors.password)} aria-describedby={resetErrors.password ? 'new-password-error' : 'recovery-password-hint'} placeholder="At least 8 characters" {...registerReset('password')} /><button type="button" onClick={() => setShowPassword((show) => !show)} aria-label={showPassword ? 'Hide new password' : 'Show new password'} aria-pressed={showPassword}>{showPassword ? 'Hide' : 'Show'}</button></div>
              {resetErrors.password && <small id="new-password-error" className="recovery-field-error">{resetErrors.password.message}</small>}
              <div className="recovery-strength" aria-live="polite"><span className={`recovery-strength__bar recovery-strength__bar--${strength.toLowerCase().replace(' ', '-')}`} /><strong>{strength}</strong></div>
              <small id="recovery-password-hint">Use 8 or more characters, including uppercase, lowercase, and a number.</small>
              <label htmlFor="repeat-new-password">Repeat password</label>
              <div className="recovery-password-field"><input id="repeat-new-password" type={showConfirmation ? 'text' : 'password'} autoComplete="new-password" aria-invalid={Boolean(resetErrors.confirmPassword)} aria-describedby={resetErrors.confirmPassword ? 'repeat-password-error' : undefined} placeholder="Re-enter your password" {...registerReset('confirmPassword')} /><button type="button" onClick={() => setShowConfirmation((show) => !show)} aria-label={showConfirmation ? 'Hide password confirmation' : 'Show password confirmation'} aria-pressed={showConfirmation}>{showConfirmation ? 'Hide' : 'Show'}</button></div>
              {resetErrors.confirmPassword && <small id="repeat-password-error" className="recovery-field-error">{resetErrors.confirmPassword.message}</small>}
              <button className="recovery-primary" type="submit" disabled={!resetReady || validatingCode || resetting || passwordUpdated}>
                {validatingCode ? <><span className="recovery-spinner" aria-hidden="true" />Checking link…</> : resetting ? <><span className="recovery-spinner" aria-hidden="true" />Updating…</> : 'Update password'}
              </button>
              {passwordNotice && <p className="recovery-notice" role={passwordNotice.startsWith('Password updated') ? 'status' : 'alert'}>{passwordNotice}</p>}
              {!resetReady && !validatingCode && !passwordUpdated && <Link className="recovery-secondary recovery-new-link" href="/forgot-password">Request a new link</Link>}
            </form>
          </div>
          <Link className="recovery-login-link" href="/login">Go to login <span aria-hidden="true">→</span></Link>
        </section>
      </div>
    </main>
  </div>;
}
