import 'server-only';

import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';

export type AdminInvoiceStatus = 'DUE' | 'PAYMENT_REVIEW' | 'PAID' | 'WAIVED' | 'CANCELLED';
export type AdminInvoice = {
  id: string;
  invoiceNumber: string;
  userId: string;
  payerName: string;
  email: string;
  title: string;
  amount: number;
  status: AdminInvoiceStatus;
  paymentMethod: string;
  paymentReference: string;
  createdAt: number;
  paymentSubmittedAt: number;
};
export type AdminInvoiceAction = 'VERIFY_PAYMENT' | 'RETURN_FOR_CORRECTION' | 'WAIVE';

function text(value: unknown, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

function number(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function invoiceStatus(value: unknown): AdminInvoiceStatus {
  return value === 'PAYMENT_REVIEW' || value === 'PAID' || value === 'WAIVED' || value === 'CANCELLED' ? value : 'DUE';
}

export async function listAdminInvoices(): Promise<AdminInvoice[]> {
  const snapshot = await getFirebaseAdminFirestore().collection('invoices').get();
  return snapshot.docs.map((document) => {
    const data = document.data();
    return {
      id: document.id,
      invoiceNumber: text(data.invoiceNumber, `INV-${document.id.slice(0, 8).toUpperCase()}`),
      userId: text(data.userId),
      payerName: text(data.name, text(data.email, 'Account holder')),
      email: text(data.email),
      title: text(data.title, 'Scholara invoice'),
      amount: number(data.amountDue),
      status: invoiceStatus(data.status),
      paymentMethod: text(data.paymentMethod),
      paymentReference: text(data.paymentReference),
      createdAt: number(data.createdAt),
      paymentSubmittedAt: number(data.paymentSubmittedAt),
    } satisfies AdminInvoice;
  }).sort((a, b) => b.createdAt - a.createdAt);
}

export async function applyAdminInvoiceAction(
  adminId: string,
  invoiceId: string,
  action: AdminInvoiceAction,
  reason: string,
) {
  const firestore = getFirebaseAdminFirestore();
  const invoiceRef = firestore.collection('invoices').doc(invoiceId);
  return firestore.runTransaction(async (transaction) => {
    const invoiceSnapshot = await transaction.get(invoiceRef);
    if (!invoiceSnapshot.exists) return 'NOT_FOUND' as const;
    const invoice = invoiceSnapshot.data() ?? {};
    const currentStatus = invoiceStatus(invoice.status);
    const validAction = action === 'VERIFY_PAYMENT'
      ? currentStatus === 'PAYMENT_REVIEW'
      : action === 'RETURN_FOR_CORRECTION'
        ? currentStatus === 'PAYMENT_REVIEW'
        : currentStatus === 'DUE';
    if (!validAction) return 'CONFLICT' as const;

    const now = Date.now();
    const applicationRef = invoice.sourceType === 'MEMBERSHIP_APPLICATION' && typeof invoice.sourceId === 'string'
      ? firestore.collection('membershipApplications').doc(invoice.sourceId)
      : null;
    const applicationSnapshot = applicationRef ? await transaction.get(applicationRef) : null;

    if (action === 'VERIFY_PAYMENT') {
      transaction.update(invoiceRef, { status: 'PAID', paymentStatus: 'PAID', verifiedBy: adminId, verifiedAt: now, updatedAt: now });
      if (applicationRef && applicationSnapshot?.exists) {
        transaction.update(applicationRef, { status: 'PAYMENT_VERIFIED', paymentStatus: 'PAID', paymentVerifiedBy: adminId, paymentVerifiedAt: now, updatedAt: now });
      }
      return 'UPDATED' as const;
    }

    if (action === 'RETURN_FOR_CORRECTION') {
      transaction.update(invoiceRef, { status: 'DUE', paymentStatus: 'UNPAID', paymentReviewNote: reason, reviewedBy: adminId, reviewedAt: now, updatedAt: now });
      if (applicationRef && applicationSnapshot?.exists) {
        transaction.update(applicationRef, { status: 'PENDING_PAYMENT', paymentStatus: 'UNPAID', lastPaymentReviewNote: reason, updatedAt: now });
      }
      return 'UPDATED' as const;
    }

    transaction.update(invoiceRef, { status: 'WAIVED', paymentStatus: 'WAIVED', waiverReason: reason, waivedBy: adminId, waivedAt: now, updatedAt: now });
    if (applicationRef && applicationSnapshot?.exists) {
      transaction.update(applicationRef, { status: 'PAYMENT_WAIVED', paymentStatus: 'WAIVED', waivedBy: adminId, waivedAt: now, updatedAt: now });
    }
    return 'UPDATED' as const;
  });
}
