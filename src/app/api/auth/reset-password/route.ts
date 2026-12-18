import { createHash } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { consumeAuthAttempt } from '@/lib/server/auth-rate-limit';
import { resetPasswordSchema } from '@/lib/validations/auth';

export const runtime = 'nodejs';

const firebaseErrorSchema = z.object({ error: z.object({ message: z.string().optional() }).optional() }).passthrough();
const resetRequestSchema = resetPasswordSchema;

function firebaseApiUrl() {
  const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  return key ? `https://identitytoolkit.googleapis.com/v1/accounts:resetPassword?key=${encodeURIComponent(key)}` : null;
}

async function sendFirebaseRequest(body: Record<string, string>) {
  const url = firebaseApiUrl();
  if (!url) throw new Error('Firebase API configuration is missing.');
  return fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    cache: 'no-store',
    body: JSON.stringify(body),
  });
}

function sameOrigin(request: NextRequest) {
  const origin = request.headers.get('origin');
  return !origin || origin === request.nextUrl.origin;
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });

  const parsed = resetRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Check the password fields and try again.' }, { status: 400 });
  }

  const ip = request.headers.get('x-real-ip')
    || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || 'unknown';
  const ipHash = createHash('sha256').update(ip).digest('hex');
  const rate = consumeAuthAttempt(`password-reset:confirm:${ipHash}`, 5, 60 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json({ error: 'Too many attempts. Request a new link and try again later.' }, {
      status: 429,
      headers: { 'Retry-After': String(rate.retryAfterSeconds), 'Cache-Control': 'no-store' },
    });
  }

  try {
    const validation = await sendFirebaseRequest({ oobCode: parsed.data.token });
    if (!validation.ok) return NextResponse.json({ error: 'This reset link is invalid or has expired.' }, { status: 400 });
    const tokenDetails = await validation.json() as { email?: string };
    if (tokenDetails.email?.trim().toLowerCase() !== parsed.data.email) {
      return NextResponse.json({ error: 'This reset link is invalid or has expired.' }, { status: 400 });
    }

    const response = await sendFirebaseRequest({ oobCode: parsed.data.token, newPassword: parsed.data.password });
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      const parsedError = firebaseErrorSchema.safeParse(result);
      const code = parsedError.success ? parsedError.data.error?.message || '' : '';
      if (['EXPIRED_OOB_CODE', 'INVALID_OOB_CODE', 'EMAIL_NOT_FOUND', 'USER_DISABLED'].includes(code)) {
        return NextResponse.json({ error: 'This reset link is invalid or has expired.' }, { status: 400 });
      }
      if (code === 'WEAK_PASSWORD' || code.startsWith('WEAK_PASSWORD')) {
        return NextResponse.json({ error: 'Use at least 8 characters, including uppercase, lowercase, and a number.' }, { status: 400 });
      }
      return NextResponse.json({ error: 'We could not update your password right now. Try again shortly.' }, { status: 503 });
    }

    return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'We could not update your password right now. Try again shortly.' }, { status: 503 });
  }
}
