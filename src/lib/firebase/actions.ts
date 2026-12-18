'use client';

import { sendEmailVerification, sendPasswordResetEmail, type User } from 'firebase/auth';
import { getFirebaseAuth } from '@/lib/firebase/client';

export function sendVerificationEmail(user: User) {
  return sendEmailVerification(user, { url: `${window.location.origin}/verify-email` });
}

export function requestPasswordReset(email: string) {
  return sendPasswordResetEmail(getFirebaseAuth(), email.trim().toLowerCase(), {
    url: `${window.location.origin}/forgot-password`,
  });
}
