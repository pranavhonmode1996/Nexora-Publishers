import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import { getVerifiedSession } from '@/lib/firebase/session';
import { consumeAuthAttempt } from '@/lib/server/auth-rate-limit';

export const runtime = 'nodejs';

const applicationSchema = z.object({
  plan: z.enum(['Individual', 'Institutional']),
  years: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  name: z.string().trim().min(2).max(100),
  affiliation: z.string().trim().min(2).max(160),
  country: z.string().trim().min(2).max(80),
  journal: z.string().trim().min(2).max(140),
});

const annualPrices = { Individual: 1490, Institutional: 6800 } as const;
const discounts = { 1: 0, 2: 15, 3: 25 } as const;

function quote(plan: keyof typeof annualPrices, years: keyof typeof discounts) {
  const baseAmount = annualPrices[plan] * years;
  const amountDue = plan === 'Individual' && years === 2
    ? 2530
    : Math.round(baseAmount * (1 - discounts[years] / 100));
  return { baseAmount, amountDue, discountAmount: baseAmount - amountDue };
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });
  }

  const user = await getVerifiedSession();
  if (!user) return NextResponse.json({ error: 'Sign in to submit a membership request.' }, { status: 401 });

  const limit = consumeAuthAttempt(`membership-application:${user.uid}`, 5, 60 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many membership requests. Please try again later.' }, {
      status: 429,
      headers: { 'Retry-After': String(limit.retryAfterSeconds), 'Cache-Control': 'no-store' },
    });
  }

  const parsed = applicationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Check your membership details and try again.' }, { status: 400 });
  }

  try {
    const pricing = quote(parsed.data.plan, parsed.data.years);
    const firestore = getFirebaseAdminFirestore();
    const application = firestore.collection('membershipApplications').doc();
    const invoiceNumber = `INV-${application.id.slice(-8).toUpperCase()}`;
    const batch = firestore.batch();
    batch.set(application, {
      userId: user.uid,
      email: typeof user.email === 'string' ? user.email.toLowerCase() : null,
      plan: parsed.data.plan,
      years: parsed.data.years,
      name: parsed.data.name,
      affiliation: parsed.data.affiliation,
      country: parsed.data.country,
      journal: parsed.data.journal,
      currency: 'USD',
      ...pricing,
      status: 'PENDING_PAYMENT',
      paymentStatus: 'NOT_COLLECTED',
      invoiceId: application.id,
      invoiceNumber,
      createdAt: Date.now(),
    });
    batch.set(firestore.collection('invoices').doc(application.id), {
      userId: user.uid,
      email: typeof user.email === 'string' ? user.email.toLowerCase() : null,
      name: parsed.data.name,
      affiliation: parsed.data.affiliation,
      invoiceNumber,
      title: `${parsed.data.years}-year ${parsed.data.plan} membership`,
      sourceType: 'MEMBERSHIP_APPLICATION',
      sourceId: application.id,
      currency: 'USD',
      amountDue: pricing.amountDue,
      status: 'DUE',
      paymentStatus: 'UNPAID',
      createdAt: Date.now(),
    });
    await batch.commit();
    return NextResponse.json({ ok: true, applicationId: application.id, ...pricing }, {
      status: 201,
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (error) {
    console.error('Membership application save failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'We could not save your membership request. Please try again.' }, { status: 503 });
  }
}
