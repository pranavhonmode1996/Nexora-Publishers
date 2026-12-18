'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { applyActionCode, reload, signOut } from 'firebase/auth';
import { useAuth } from '@/components/auth/AuthProvider';
import { sendVerificationEmail } from '@/lib/firebase/actions';
import { getFirebaseAuth } from '@/lib/firebase/client';
import './EmailVerification.scss';

export function EmailVerification({ sent = false }: { sent?: boolean }) {
  const router = useRouter();
  const { user } = useAuth();
  const [status, setStatus] = useState(sent ? 'sent' : 'checking');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [profilePending, setProfilePending] = useState(false);

  useEffect(() => {
    if (sent) {
      setProfilePending(new URLSearchParams(window.location.search).get('profile') === 'pending');
      setStatus('sent');
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const actionCode = params.get('oobCode');
    if (params.get('mode') === 'resetPassword' && actionCode) {
      router.replace(`/forgot-password?mode=resetPassword&oobCode=${encodeURIComponent(actionCode)}`);
      return;
    }
    if (params.get('mode') === 'verifyEmail' && actionCode) {
      applyActionCode(getFirebaseAuth(), actionCode)
        .then(() => setStatus('verified'))
        .catch(() => {
          setStatus('invalid');
          setMessage('This verification link is invalid or has expired. Sign in to request another one.');
        });
      return;
    }

    if (user) {
      reload(user).then(() => setStatus(user.emailVerified ? 'verified' : 'sent'))
        .catch(() => setStatus('sent'));
    } else {
      setStatus('sent');
    }
  }, [sent, user]);

  const resend = async () => {
    if (!user) return;
    setBusy(true);
    setMessage('');
    try {
      await reload(user);
      if (user.emailVerified) {
        setStatus('verified');
      } else {
        await sendVerificationEmail(user);
        setMessage('A new verification email has been sent.');
      }
    } catch {
      setMessage('We could not send the verification email. Please try again shortly.');
    } finally {
      setBusy(false);
    }
  };

  const continueToSignIn = async () => {
    setBusy(true);
    try {
      if (user) {
        await reload(user);
        if (!user.emailVerified) {
          setMessage('Your email is not verified yet. Open the link from your inbox, then try again.');
          return;
        }
        await signOut(getFirebaseAuth());
      }
      router.replace('/login?verified=1');
    } finally {
      setBusy(false);
    }
  };

  return <main className="email-verification">
    <section className="email-verification__card" aria-labelledby="verification-title" aria-live="polite">
      <span className="email-verification__icon" aria-hidden="true">{status === 'verified' ? '✓' : '✉'}</span>
      <p className="email-verification__eyebrow">SCHOLARA ACCOUNT</p>
      <h1 id="verification-title">{status === 'verified' ? 'Email verified' : status === 'invalid' ? 'Verification link expired' : 'Check your email'}</h1>
      <p>{status === 'verified' ? 'Your email address is confirmed. Sign in to continue to your Scholara portal.' : `We sent a verification link to ${user?.email || 'your email address'}. Open it, then return here to continue.`}</p>
      {profilePending && <p className="email-verification__notice">Your account was created, but some profile details could not be saved. Ask the site administrator to complete Firebase server setup, then update your profile.</p>}
      {message && <p className="email-verification__notice" role="status">{message}</p>}
      {status === 'verified' ? <button className="email-verification__primary" type="button" disabled={busy} onClick={continueToSignIn}>Go to sign in <span aria-hidden="true">→</span></button> : <>
        <button className="email-verification__primary" type="button" disabled={busy || !user} onClick={continueToSignIn}>{busy ? 'Checking…' : 'I have verified my email'}</button>
        {user && <button className="email-verification__secondary" type="button" disabled={busy} onClick={resend}>{busy ? 'Sending…' : 'Resend verification email'}</button>}
      </>}
      <Link className="email-verification__back" href="/login">Back to sign in</Link>
    </section>
  </main>;
}
