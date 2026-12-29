import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { reviewMembershipApplication } from '@/lib/data/admin-memberships';
import { getAdminApiUser } from '@/lib/server/admin-api';

export const runtime = 'nodejs';

const reviewSchema = z.object({
  action: z.enum(['APPROVE', 'REJECT']),
  reason: z.string().trim().max(300).optional().default(''),
}).superRefine((value, context) => {
  if (value.action === 'REJECT' && value.reason.length < 10) {
    context.addIssue({ code: 'custom', path: ['reason'], message: 'Enter a reason with at least 10 characters.' });
  }
});

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const origin = request.headers.get('origin');
  if (origin && origin !== request.nextUrl.origin) return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });
  const auth = await getAdminApiUser();
  if (!auth.ok) return auth.response;

  const parsed = reviewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Check the action and reason, then try again.' }, { status: 400 });
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{8,128}$/.test(id)) return NextResponse.json({ error: 'Membership application not found.' }, { status: 404 });

  try {
    const result = await reviewMembershipApplication(auth.userId, id, parsed.data.action, parsed.data.reason);
    if (result.result === 'NOT_FOUND') return NextResponse.json({ error: 'Membership application not found.' }, { status: 404 });
    if (result.result === 'INVALID') return NextResponse.json({ error: 'Membership application is missing account details.' }, { status: 409 });
    if (result.result === 'PAYMENT_REQUIRED') return NextResponse.json({ error: 'Verify or waive the invoice before activating this membership.' }, { status: 409 });
    if (result.result === 'ALREADY_ACTIVE') return NextResponse.json({ ok: true, status: 'ACTIVE', membershipId: result.memberId });
    if (result.result === 'CONFLICT') return NextResponse.json({ error: 'A paid or active membership cannot be rejected here. Resolve any refund separately.' }, { status: 409 });
    return NextResponse.json({ ok: true, status: result.result === 'APPROVED' ? 'ACTIVE' : 'REJECTED', membershipId: result.result === 'APPROVED' ? result.memberId : undefined }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Admin membership review failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'Could not update this membership application.' }, { status: 503 });
  }
}
