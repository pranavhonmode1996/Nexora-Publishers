import { createHash } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import { consumeAuthAttempt } from '@/lib/server/auth-rate-limit';

export const runtime = 'nodejs';

const inquirySchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(254),
  subject: z.enum(['Editorial Inquiry', 'Membership & Institutional Quote', 'Billing & Invoice', 'Technical Support']),
  journal: z.string().trim().max(140).optional().default(''),
  message: z.string().trim().min(10).max(5000),
  website: z.string().max(200).optional().default(''),
});

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });
  }

  const parsed = inquirySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Check your contact details and message, then try again.' }, { status: 400 });
  }

  // Quietly accept bot submissions without storing them or revealing the honeypot.
  if (parsed.data.website.trim()) return NextResponse.json({ ok: true }, { status: 201 });

  const ip = request.headers.get('x-real-ip')
    || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || 'unknown';
  const key = createHash('sha256').update(ip).digest('hex');
  const limit = consumeAuthAttempt(`contact:${key}`, 5, 60 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many messages were sent. Please try again later.' }, {
      status: 429,
      headers: { 'Retry-After': String(limit.retryAfterSeconds), 'Cache-Control': 'no-store' },
    });
  }

  try {
    await getFirebaseAdminFirestore().collection('contactInquiries').add({
      name: parsed.data.name,
      email: parsed.data.email,
      subject: parsed.data.subject,
      journal: parsed.data.journal,
      message: parsed.data.message,
      privacyConsent: true,
      status: 'NEW',
      createdAt: Date.now(),
    });
    return NextResponse.json({ ok: true }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Contact inquiry save failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'We could not save your message right now. Please try again.' }, { status: 503 });
  }
}
