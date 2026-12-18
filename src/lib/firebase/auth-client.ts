'use client';

import type { User } from 'firebase/auth';

export async function checkAuthAttempt(email: string, intent: 'sign-in' | 'register') {
  const response = await fetch('/api/auth/attempt', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ email, intent }),
  });
  if (response.ok) return;
  const result = await response.json().catch(() => null) as { error?: string } | null;
  throw new Error(result?.error || 'Too many attempts. Try again shortly.');
}

export async function createServerSession(user: User, rememberMe = true) {
  let idToken = await user.getIdToken();

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const response = await fetch('/api/auth/session', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ idToken, rememberMe }),
    });

    if (response.status === 409 && attempt === 0) {
      idToken = await user.getIdToken(true);
      continue;
    }

    if (!response.ok) {
      const result = await response.json().catch(() => null) as { error?: string } | null;
      throw new Error(result?.error || 'Unable to create a secure session.');
    }

    return;
  }

  throw new Error('Unable to refresh your account permissions. Please sign in again.');
}

export async function clearServerSession() {
  await fetch('/api/auth/session', { method: 'DELETE', credentials: 'same-origin' });
}

export async function getDashboardPath(user: User) {
  const { claims } = await user.getIdTokenResult();
  switch (claims.role) {
    case 'ADMIN': return '/dashboard/admin';
    case 'EDITOR': return '/dashboard/editor';
    case 'REVIEWER': return '/dashboard/reviewer';
    default: return '/dashboard/author';
  }
}

export function getSafeCallbackUrl(value: string | null) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return null;
  try {
    const parsed = new URL(value, window.location.origin);
    return parsed.origin === window.location.origin ? `${parsed.pathname}${parsed.search}${parsed.hash}` : null;
  } catch {
    return null;
  }
}
