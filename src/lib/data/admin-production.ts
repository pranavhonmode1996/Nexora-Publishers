import 'server-only';

import { getFirebaseAdminDatabase, getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import { getEditorialSubmissions, type EditorialSubmission, type ProductionStage } from '@/lib/data/editor';

const stages: ProductionStage[] = ['COPYEDITING', 'TYPESETTING', 'AUTHOR_PROOF', 'READY_TO_PUBLISH', 'PUBLISHED'];
const stageLabels: Record<ProductionStage, string> = {
  COPYEDITING: 'Copyediting',
  TYPESETTING: 'Typesetting',
  AUTHOR_PROOF: 'Author proof',
  READY_TO_PUBLISH: 'Ready to publish',
  PUBLISHED: 'Published',
};

export type AdminProductionItem = EditorialSubmission & { productionStage: ProductionStage };

export async function listAdminProductionItems(): Promise<AdminProductionItem[]> {
  const submissions = await getEditorialSubmissions({ includePublished: true });
  return submissions
    .filter((submission) => submission.status === 'ACCEPTED' || submission.status === 'PUBLISHED')
    .map((submission) => ({
      ...submission,
      productionStage: submission.status === 'PUBLISHED' ? 'PUBLISHED' : submission.productionStage ?? 'COPYEDITING',
    }))
    .sort((a, b) => a.updatedAt - b.updatedAt);
}

export async function advanceProductionStage(input: { submissionId: string; adminId: string; expectedStage: ProductionStage }) {
  const submissions = await getEditorialSubmissions({ includePublished: true });
  const submission = submissions.find((item) => item.id === input.submissionId);
  if (!submission) return { result: 'NOT_FOUND' as const };
  if (input.expectedStage === 'READY_TO_PUBLISH') {
    const assignedIssue = await getFirebaseAdminFirestore().collection('publicationAssignments').doc(input.submissionId).get();
    if (assignedIssue.exists) return { result: 'ASSIGNED_TO_ISSUE' as const };
  }
  const ref = getFirebaseAdminDatabase().ref(`users/${submission.ownerId}/manuscripts/${submission.id}`);
  const now = Date.now();
  let previousStage: ProductionStage | null = null;
  const transaction = await ref.transaction((raw) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return;
    const current = raw as Record<string, unknown>;
    if (current.status !== 'ACCEPTED' && current.status !== 'PUBLISHED') return;
    const currentProduction = current.production && typeof current.production === 'object' && !Array.isArray(current.production)
      ? current.production as Record<string, unknown>
      : {};
    const savedStage = stages.includes(currentProduction.stage as ProductionStage)
      ? currentProduction.stage as ProductionStage
      : current.status === 'PUBLISHED' ? 'PUBLISHED' : 'COPYEDITING';
    const currentIndex = stages.indexOf(savedStage);
    if (savedStage !== input.expectedStage || currentIndex >= stages.length - 1) return;
    previousStage = savedStage;
    const nextStage = stages[currentIndex + 1];
    const history = currentProduction.history && typeof currentProduction.history === 'object' && !Array.isArray(currentProduction.history)
      ? currentProduction.history as Record<string, unknown>
      : {};
    return {
      ...current,
      ...(nextStage === 'PUBLISHED' ? { status: 'PUBLISHED' } : {}),
      updatedAt: now,
      production: {
        ...currentProduction,
        stage: nextStage,
        updatedAt: now,
        updatedBy: input.adminId,
        history: { ...history, [String(now)]: { from: savedStage, to: nextStage, changedBy: input.adminId, at: now } },
      },
    };
  });
  if (!transaction.committed || !previousStage) return { result: 'CONFLICT' as const };

  const nextStage = stages[stages.indexOf(previousStage) + 1];
  const notificationRef = getFirebaseAdminDatabase().ref(`users/${submission.ownerId}/notifications`).push();
  await notificationRef.set({
    title: nextStage === 'PUBLISHED' ? 'Your article has been published' : 'Production update',
    message: nextStage === 'PUBLISHED'
      ? `${submission.manuscriptNumber} is now published.`
      : `${submission.manuscriptNumber} moved to ${stageLabels[nextStage]}.`,
    href: `/dashboard/author/submissions/${submission.id}`,
    isRead: false,
    createdAt: now,
  });
  return { result: 'UPDATED' as const, stage: nextStage };
}
