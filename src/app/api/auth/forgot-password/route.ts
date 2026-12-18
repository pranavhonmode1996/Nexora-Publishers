import { createHash } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { consumeAuthAttempt } from '@/lib/server/auth-rate-limit';
import { forgotPasswordSchema } from '@/lib/validations/auth';

export const runtime = 'nodejs';

const GENERIC_RESPONSE = { message: "If an account exists for this email, we've sent a reset link." };
const HOUR_MS = 60 * 60 * 1000;
const requestSchema = forgotPasswordSchema;

function hash(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });
  }

  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });

  const ip = request.headers.get('x-real-ip')
    || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || 'unknown';
  const emailKey = consumeAuthAttempt(`password-reset:email:${hash(parsed.data.email)}`, 3, HOUR_MS);
  const ipKey = consumeAuthAttempt(`password-reset:ip:${hash(ip)}`, 10, HOUR_MS);
  if (!emailKey.allowed || !ipKey.allowed) {
    const retryAfterSeconds = Math.max(emailKey.retryAfterSeconds, ipKey.retryAfterSeconds);
    return NextResponse.json(GENERIC_RESPONSE, {
      status: 429,
      headers: { 'Retry-After': String(retryAfterSeconds), 'Cache-Control': 'no-store' },
    });
  }

  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const appUrl = process.env.APP_URL || request.nextUrl.origin;
  if (!apiKey) return NextResponse.json({ error: 'Password reset is temporarily unavailable.' }, { status: 503 });

  try {
    const firebaseResponse = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          requestType: 'PASSWORD_RESET',
          email: parsed.data.email,
          continueUrl: new URL('/reset-password', appUrl).toString(),
          canHandleCodeInApp: true,
        }),
      },
    );

    if (firebaseResponse.ok) return NextResponse.json(GENERIC_RESPONSE, { headers: { 'Cache-Control': 'no-store' } });

    const errorBody = await firebaseResponse.json().catch(() => null) as { error?: { message?: string } } | null;
    const code = errorBody?.error?.message || '';
    if (code === 'EMAIL_NOT_FOUND' || code.startsWith('INVALID_EMAIL')) {
      return NextResponse.json(GENERIC_RESPONSE, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (code.includes('TOO_MANY_ATTEMPTS')) {
      return NextResponse.json(GENERIC_RESPONSE, {
        status: 429,
        headers: { 'Retry-After': '3600', 'Cache-Control': 'no-store' },
      });
    }

    return NextResponse.json({ error: 'Password reset is temporarily unavailable.' }, { status: 503 });
  } catch {
    return NextResponse.json({ error: 'Password reset is temporarily unavailable.' }, { status: 503 });
  }
}
