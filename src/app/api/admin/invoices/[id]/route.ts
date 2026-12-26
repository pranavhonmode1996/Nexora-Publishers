import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { applyAdminInvoiceAction, type AdminInvoiceAction } from '@/lib/data/admin-billing';
import { getAdminApiUser } from '@/lib/server/admin-api';

export const runtime = 'nodejs';

const actionSchema = z.object({
  action: z.enum(['VERIFY_PAYMENT', 'RETURN_FOR_CORRECTION', 'WAIVE']),
  reason: z.string().trim().max(300).optional().default(''),
}).superRefine((value, context) => {
  if (value.action !== 'VERIFY_PAYMENT' && value.reason.length < 10) {
    context.addIssue({ code: 'custom', path: ['reason'], message: 'Enter a reason with at least 10 characters.' });
  }
});

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const origin = request.headers.get('origin');
  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });
  }

  const auth = await getAdminApiUser();
  if (!auth.ok) return auth.response;
  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Check the action and reason, then try again.' }, { status: 400 });
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{8,128}$/.test(id)) return NextResponse.json({ error: 'Invoice not found.' }, { status: 404 });

  try {
    const result = await applyAdminInvoiceAction(auth.userId, id, parsed.data.action as AdminInvoiceAction, parsed.data.reason);
    if (result === 'NOT_FOUND') return NextResponse.json({ error: 'Invoice not found.' }, { status: 404 });
    if (result === 'CONFLICT') return NextResponse.json({ error: 'This invoice status changed. Refresh and try again.' }, { status: 409 });
    return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Admin invoice action failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'Could not update this invoice.' }, { status: 503 });
  }
}
