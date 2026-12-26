import type { Metadata } from 'next';
import { InvoicesPayments } from '@/components/invoices-payments/InvoicesPayments';
import { getAuthorInvoices } from '@/lib/data/billing';
import { requireRole } from '@/lib/firebase/session';

export const metadata: Metadata = {
  title: 'Invoices & Payments — Scholara',
  description: 'Review invoice balances, membership coverage, and payment options.',
};

export default async function InvoicesPage() {
  const session = await requireRole('AUTHOR');
  const invoices = await getAuthorInvoices(session.uid);
  return <InvoicesPayments initialInvoices={invoices} />;
}
