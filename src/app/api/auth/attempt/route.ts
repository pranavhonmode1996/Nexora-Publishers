import { createHash } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { consumeAuthAttempt } from '@/lib/server/auth-rate-limit';

export const runtime = 'nodejs';

const attemptSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  intent: z.enum(['sign-in', 'register']),
});

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (origin && origin !== request.nextUrl.origin) return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });

  const parsed = attemptSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });

  const forwardedFor = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = request.headers.get('x-real-ip') || forwardedFor || 'unknown';
  const emailHash = createHash('sha256').update(parsed.data.email).digest('hex');
  const result = consumeAuthAttempt(`${parsed.data.intent}:${ip}:${emailHash}`);
  if (!result.allowed) {
    return NextResponse.json({ error: 'Too many attempts. Wait a minute and try again.' }, {
      status: 429,
      headers: { 'Retry-After': String(result.retryAfterSeconds) },
    });
  }

  return NextResponse.json({ ok: true });
}
