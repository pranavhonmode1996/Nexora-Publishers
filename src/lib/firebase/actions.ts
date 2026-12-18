'use client';

import { sendEmailVerification, type User } from 'firebase/auth';

export function sendVerificationEmail(user: User) {
  return sendEmailVerification(user, { url: `${window.location.origin}/verify-email` });
}

