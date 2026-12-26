import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { submitInvoicePaymentReference } from '@/lib/data/billing';
import { getAuthorApiUser } from '@/lib/server/author-api';

export const runtime = 'nodejs';

const paymentReferenceSchema = z.object({
  method: z.enum(['BANK_TRANSFER', 'OTHER']),
  reference: z.string().trim().min(3).max(100),
});

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const origin = request.headers.get('origin');
  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });
  }

  const auth = await getAuthorApiUser();
  if (!auth.ok) return auth.response;
  const parsed = paymentReferenceSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Enter a valid payment reference.' }, { status: 400 });

  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{8,128}$/.test(id)) return NextResponse.json({ error: 'Invoice not found.' }, { status: 404 });
  try {
    const result = await submitInvoicePaymentReference(auth.userId, id, parsed.data.method, parsed.data.reference);
    if (result === 'NOT_FOUND') return NextResponse.json({ error: 'Invoice not found.' }, { status: 404 });
    if (result === 'NOT_PAYABLE') return NextResponse.json({ error: 'This invoice is no longer awaiting payment.' }, { status: 409 });
    return NextResponse.json({ ok: true, status: 'PAYMENT_REVIEW' }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Invoice payment reference save failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'We could not submit your payment reference. Please try again.' }, { status: 503 });
  }
}
