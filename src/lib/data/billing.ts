import 'server-only';

import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';

export type InvoiceStatus = 'DUE' | 'PAYMENT_REVIEW' | 'PAID' | 'WAIVED' | 'CANCELLED';
export type AuthorInvoice = {
  id: string;
  invoiceNumber: string;
  title: string;
  amount: number;
  currency: 'USD';
  status: InvoiceStatus;
  createdAt: number;
};

function text(value: unknown, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

function amount(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0;
}

function status(value: unknown): InvoiceStatus {
  return value === 'PAID' || value === 'WAIVED' || value === 'PAYMENT_REVIEW' || value === 'CANCELLED' ? value : 'DUE';
}

export async function getAuthorInvoices(userId: string): Promise<AuthorInvoice[]> {
  const snapshot = await getFirebaseAdminFirestore().collection('invoices')
    .where('userId', '==', userId)
    .limit(100)
    .get();

  return snapshot.docs.map((document) => {
    const item = document.data();
    return {
      id: document.id,
      invoiceNumber: text(item.invoiceNumber, `INV-${document.id.slice(0, 8).toUpperCase()}`),
      title: text(item.title, 'Scholara invoice'),
      amount: amount(item.amountDue),
      currency: 'USD' as const,
      status: status(item.status),
      createdAt: amount(item.createdAt),
    };
  }).sort((a, b) => b.createdAt - a.createdAt);
}

export async function submitInvoicePaymentReference(
  userId: string,
  invoiceId: string,
  method: 'BANK_TRANSFER' | 'OTHER',
  reference: string,
) {
  const invoice = getFirebaseAdminFirestore().collection('invoices').doc(invoiceId);
  return getFirebaseAdminFirestore().runTransaction(async (transaction) => {
    const snapshot = await transaction.get(invoice);
    if (!snapshot.exists || snapshot.data()?.userId !== userId) return 'NOT_FOUND' as const;
    if (snapshot.data()?.status !== 'DUE') return 'NOT_PAYABLE' as const;
    transaction.update(invoice, {
      status: 'PAYMENT_REVIEW',
      paymentStatus: 'AWAITING_VERIFICATION',
      paymentMethod: method,
      paymentReference: reference,
      paymentSubmittedAt: Date.now(),
      updatedAt: Date.now(),
    });
    return 'SUBMITTED' as const;
  });
}
