import { NextResponse } from 'next/server';
import { listAdminInvoices } from '@/lib/data/admin-billing';
import { getAdminApiUser } from '@/lib/server/admin-api';

export const runtime = 'nodejs';

export async function GET() {
  const auth = await getAdminApiUser();
  if (!auth.ok) return auth.response;
  try {
    const invoices = await listAdminInvoices();
    return NextResponse.json({ invoices }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Admin invoice list failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'Could not load invoices.' }, { status: 503 });
  }
}
