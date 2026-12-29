import 'server-only';

import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';

export type MembershipApplicationStatus = 'PENDING_PAYMENT' | 'PAYMENT_VERIFIED' | 'PAYMENT_WAIVED' | 'ACTIVE' | 'REJECTED';
export type AdminMembershipApplication = {
  id: string;
  userId: string;
  name: string;
  email: string;
  affiliation: string;
  country: string;
  journal: string;
  plan: string;
  years: number;
  amountDue: number;
  paymentStatus: string;
  status: MembershipApplicationStatus;
  createdAt: number;
  membershipId: string;
};

function text(value: unknown, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

function number(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function appStatus(value: unknown): MembershipApplicationStatus {
  if (value === 'PAYMENT_VERIFIED' || value === 'PAYMENT_WAIVED' || value === 'ACTIVE' || value === 'REJECTED') return value;
  return 'PENDING_PAYMENT';
}

export async function listAdminMembershipApplications(): Promise<AdminMembershipApplication[]> {
  const snapshot = await getFirebaseAdminFirestore().collection('membershipApplications').get();
  return snapshot.docs.map((document) => {
    const item = document.data();
    return {
      id: document.id,
      userId: text(item.userId),
      name: text(item.name, 'Applicant'),
      email: text(item.email),
      affiliation: text(item.affiliation),
      country: text(item.country),
      journal: text(item.journal),
      plan: text(item.plan),
      years: number(item.years),
      amountDue: number(item.amountDue),
      paymentStatus: text(item.paymentStatus, 'NOT_COLLECTED'),
      status: appStatus(item.status),
      createdAt: number(item.createdAt),
      membershipId: text(item.membershipId),
    } satisfies AdminMembershipApplication;
  }).sort((a, b) => b.createdAt - a.createdAt);
}

export async function reviewMembershipApplication(adminId: string, applicationId: string, action: 'APPROVE' | 'REJECT', reason: string) {
  const firestore = getFirebaseAdminFirestore();
  const applicationRef = firestore.collection('membershipApplications').doc(applicationId);
  return firestore.runTransaction(async (transaction) => {
    const applicationSnapshot = await transaction.get(applicationRef);
    if (!applicationSnapshot.exists) return { result: 'NOT_FOUND' as const };
    const application = applicationSnapshot.data() ?? {};
    const currentStatus = appStatus(application.status);
    const userId = text(application.userId);
    if (!userId) return { result: 'INVALID' as const };

    if (action === 'APPROVE') {
      const existingMemberId = text(application.membershipId);
      if (currentStatus === 'ACTIVE' && existingMemberId) return { result: 'ALREADY_ACTIVE' as const, memberId: existingMemberId };
      const isPayable = currentStatus === 'PAYMENT_VERIFIED' || currentStatus === 'PAYMENT_WAIVED';
      if (!isPayable) return { result: 'PAYMENT_REQUIRED' as const };

      const membershipRef = firestore.collection('memberships').doc(applicationId);
      const userRef = firestore.collection('users').doc(userId);
      const [membershipSnapshot, userSnapshot] = await Promise.all([
        transaction.get(membershipRef),
        transaction.get(userRef),
      ]);
      if (membershipSnapshot.exists) return { result: 'ALREADY_ACTIVE' as const, memberId: text(membershipSnapshot.data()?.membershipId) };

      const now = Date.now();
      const years = Math.min(3, Math.max(1, Math.trunc(number(application.years)) || 1));
      const endDate = new Date(now);
      endDate.setUTCFullYear(endDate.getUTCFullYear() + years);
      const membershipId = `SCH-${endDate.getUTCFullYear()}-${userId.slice(-5).toUpperCase()}-${applicationId.slice(-4).toUpperCase()}`;
      const currentUser = userSnapshot.data() ?? {};
      const currentMembership = currentUser.membership && typeof currentUser.membership === 'object' ? currentUser.membership : {};

      transaction.create(membershipRef, {
        userId,
        applicationId,
        membershipId,
        planName: `${years}-Year ${text(application.plan, 'Individual')} Plan`,
        plan: text(application.plan),
        years,
        affiliation: text(application.affiliation),
        country: text(application.country),
        journal: text(application.journal),
        status: 'ACTIVE',
        startsAt: now,
        expiresAt: endDate.getTime(),
        paymentStatus: text(application.paymentStatus),
        benefits: ['Membership benefits applied to eligible submissions'],
        approvedBy: adminId,
        approvedAt: now,
        createdAt: now,
      });
      transaction.update(applicationRef, { status: 'ACTIVE', membershipId, approvedBy: adminId, approvedAt: now, updatedAt: now });
      transaction.set(userRef, { membership: { ...currentMembership, activeMembershipId: applicationId } }, { merge: true });
      return { result: 'APPROVED' as const, memberId: membershipId };
    }

    if (currentStatus !== 'PENDING_PAYMENT' && currentStatus !== 'PAYMENT_WAIVED') return { result: 'CONFLICT' as const };
    const invoiceId = text(application.invoiceId);
    const invoiceRef = invoiceId ? firestore.collection('invoices').doc(invoiceId) : null;
    const invoiceSnapshot = invoiceRef ? await transaction.get(invoiceRef) : null;
    const now = Date.now();
    transaction.update(applicationRef, { status: 'REJECTED', rejectionReason: reason, rejectedBy: adminId, rejectedAt: now, updatedAt: now });
    if (invoiceRef && invoiceSnapshot?.exists && invoiceSnapshot.data()?.status === 'DUE') {
      transaction.update(invoiceRef, { status: 'CANCELLED', paymentStatus: 'CANCELLED', cancellationReason: reason, cancelledBy: adminId, cancelledAt: now, updatedAt: now });
    }
    return { result: 'REJECTED' as const };
  });
}
