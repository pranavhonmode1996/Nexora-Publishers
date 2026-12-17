import type { Metadata } from 'next';
import { InvoicesPayments } from '@/components/invoices-payments/InvoicesPayments';

export const metadata: Metadata = {
  title: 'Invoices & Payments — Scholara',
  description: 'Review invoice balances, membership coverage, and payment options.',
};

export default function InvoicesPage() {
  return <InvoicesPayments />;
}
