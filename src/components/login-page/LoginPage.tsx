'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  GoogleAuthProvider,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import { checkAuthAttempt, createServerSession, getDashboardPath, getSafeCallbackUrl } from '@/lib/firebase/auth-client';
import { sendVerificationEmail } from '@/lib/firebase/actions';
import { getFirebaseAuth } from '@/lib/firebase/client';
import { signInSchema, type SignInValues } from '@/lib/validations/auth';
import './LoginPage.scss';

function authErrorMessage(error: unknown) {
  const code = (error as { code?: string })?.code;
  if (code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password') {
    return 'Email or password is incorrect.';
  }
  if (code === 'auth/user-disabled') return 'This account is currently inactive. Contact support for help.';
  if (code === 'auth/too-many-requests') return 'Too many attempts. Wait a little while and try again.';
  if (code === 'auth/popup-closed-by-user') return '';
  return error instanceof Error ? error.message : 'Unable to sign in. Please try again.';
}

export function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [pendingVerificationUser, setPendingVerificationUser] = useState<User | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resendingVerification, setResendingVerification] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
  });

  const completeSignIn = async (user: User, rememberMe: boolean) => {
    if (!user.emailVerified) {
      await sendVerificationEmail(user).catch(() => undefined);
      setPendingVerificationUser(user);
      setMessage('Please verify your email before signing in. We sent another verification link.');
      return;
    }

    await createServerSession(user, rememberMe);
    const callback = getSafeCallbackUrl(new URLSearchParams(window.location.search).get('callbackUrl'));
    router.replace(callback || await getDashboardPath(user));
    router.refresh();
  };

  const submit = async (values: SignInValues) => {
    setMessage('');
    setPendingVerificationUser(null);
    try {
      const auth = getFirebaseAuth();
      await checkAuthAttempt(values.email, 'sign-in');
      await setPersistence(auth, values.rememberMe ? browserLocalPersistence : browserSessionPersistence);
      const credential = await signInWithEmailAndPassword(auth, values.email, values.password);
      await completeSignIn(credential.user, values.rememberMe ?? false);
    } catch (error) {
      setMessage(authErrorMessage(error));
    }
  };

  const signInWithGoogle = async () => {
    setMessage('');
    setGoogleLoading(true);
    try {
      const auth = getFirebaseAuth();
      await setPersistence(auth, browserLocalPersistence);
      const credential = await signInWithPopup(auth, new GoogleAuthProvider());
      await completeSignIn(credential.user, true);
    } catch (error) {
      setMessage(authErrorMessage(error));
    } finally {
      setGoogleLoading(false);
    }
  };

  const resendVerification = async () => {
    if (!pendingVerificationUser) return;
    setResendingVerification(true);
    try {
      await sendVerificationEmail(pendingVerificationUser);
      setMessage('A new verification email is on its way. Check your inbox and spam folder.');
    } catch {
      setMessage('We could not resend the verification email right now. Please try again shortly.');
    } finally {
      setResendingVerification(false);
    }
  };

  return <main className="login-page"><section className="login-promo" aria-label="Scholara publishing benefits"><Link className="login-brand" href="/"><span aria-hidden="true">S</span>Scholara</Link><div className="login-promo__art" aria-hidden="true"><div className="promo-orbit promo-orbit--one"/><div className="promo-orbit promo-orbit--two"/><div className="promo-book"><span>OPEN<br/>ACCESS</span><strong>RESEARCH<br/>FOR ALL</strong></div><div className="promo-spark promo-spark--one">✦</div><div className="promo-spark promo-spark--two">✳</div></div><div className="login-promo__message"><blockquote>“Fast, transparent peer review without barriers.”</blockquote><ul><li><span aria-hidden="true">✓</span>Track every submission stage in real time</li><li><span aria-hidden="true">✓</span>One-click ORCID &amp; Member ID integration</li><li><span aria-hidden="true">✓</span>Review galley proofs and download receipts</li></ul></div><p className="login-promo__footer">Trusted open-access publishing for researchers worldwide.</p></section><section className="login-panel"><div className="login-form-wrap"><Link className="login-brand login-brand--mobile" href="/"><span aria-hidden="true">S</span>Scholara</Link><p className="eyebrow">AUTHOR · REVIEWER · EDITOR</p><h1>Welcome back</h1><p className="login-subtitle">Sign in to your author, reviewer, or editor portal.</p><form className="login-form" onSubmit={handleSubmit(submit)} noValidate>
    <label htmlFor="login-email">Email</label><input id="login-email" type="email" autoComplete="email" placeholder="you@university.edu" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'login-email-error' : undefined} {...register('email')}/>{errors.email && <small id="login-email-error" className="auth-field-error">{errors.email.message}</small>}
    <div className="login-password-heading"><label htmlFor="login-password">Password</label><Link href="/forgot-password">Forgot password?</Link></div><div className="login-password-field"><input id="login-password" type={showPassword?'text':'password'} autoComplete="current-password" aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'login-password-error' : 'password-hint'} placeholder="Enter your password" {...register('password')}/><button type="button" onClick={()=>setShowPassword(!showPassword)} aria-label={showPassword?'Hide password':'Show password'} aria-pressed={showPassword}><span aria-hidden="true">{showPassword?'◉':'◎'}</span></button></div>{errors.password && <small id="login-password-error" className="auth-field-error">{errors.password.message}</small>}<small id="password-hint" className="login-hint">Please enter at least 8 characters.</small>
    <label className="remember-me"><input type="checkbox" {...register('rememberMe')}/><span>Remember me</span></label>
    <button className="login-submit" type="submit" disabled={isSubmitting || googleLoading}>{isSubmitting ? 'Signing in…' : <>Login <span aria-hidden="true">→</span></>}</button>
    {message && <p className="login-message" role="alert">{message}{pendingVerificationUser && <button type="button" onClick={resendVerification} disabled={resendingVerification}>{resendingVerification ? 'Sending…' : 'Resend verification email'}</button>}</p>}
  </form><div className="login-divider"><span>or</span></div><button className="orcid-button" type="button" onClick={signInWithGoogle} disabled={isSubmitting || googleLoading}><span className="orcid-mark" aria-hidden="true">G</span>{googleLoading ? 'Connecting…' : 'Continue with Google'}</button><p className="login-register">New here? <Link href="/register">Register</Link></p><p className="login-terms">By continuing, you agree to Scholara’s <Link href="/policies">Terms of Use</Link> and <Link href="/policies">Privacy Policy</Link>.</p></div></section></main>;
}
