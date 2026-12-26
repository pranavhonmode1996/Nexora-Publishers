import 'server-only';

import { getFirebaseAdminDatabase } from '@/lib/firebase/admin';

type RawRecord = Record<string, unknown>;
export type ReviewScores = { originality: number; methodology: number; clarity: number; significance: number };
export type ReviewerReportInput = {
  scores: ReviewScores;
  authorComments: string;
  editorComments: string;
  recommendation: 'ACCEPT' | 'MINOR_REVISION' | 'MAJOR_REVISION' | 'REJECT';
  noConflict: boolean;
};
export type ReviewerDraft = ReviewerReportInput & { updatedAt: number };
export type AssignedReview = {
  id: string;
  submissionId: string;
  manuscriptNumber: string;
  title: string;
  abstract: string;
  journalName: string;
  dueAt: number;
  files: { id: string; fileName: string; fileSize: number; fileType: string }[];
  draft: ReviewerDraft | null;
  report: (ReviewerReportInput & { submittedAt: number }) | null;
};

function record(value: unknown): RawRecord {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as RawRecord : {};
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function timestamp(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function scores(value: unknown): ReviewScores | null {
  const item = record(value);
  const names: (keyof ReviewScores)[] = ['originality', 'methodology', 'clarity', 'significance'];
  if (names.some((name) => typeof item[name] !== 'number' || !Number.isInteger(item[name]) || (item[name] as number) < 1 || (item[name] as number) > 5)) return null;
  return { originality: item.originality as number, methodology: item.methodology as number, clarity: item.clarity as number, significance: item.significance as number };
}

function mapReport(value: unknown, submittedAt: number): (ReviewerReportInput & { submittedAt: number }) | null {
  const item = record(value);
  const scoreValues = scores(item.scores);
  const recommendation = item.recommendation;
  if (!scoreValues || !['ACCEPT', 'MINOR_REVISION', 'MAJOR_REVISION', 'REJECT'].includes(String(recommendation))) return null;
  return {
    scores: scoreValues,
    authorComments: text(item.authorComments),
    editorComments: text(item.editorComments),
    recommendation: recommendation as ReviewerReportInput['recommendation'],
    noConflict: item.noConflict === true,
    submittedAt,
  };
}

export async function getAssignedReview(reviewerId: string, invitationId: string): Promise<AssignedReview | null> {
  const db = getFirebaseAdminDatabase();
  const invitationSnapshot = await db.ref(`users/${reviewerId}/reviewInvitations/${invitationId}`).get();
  if (!invitationSnapshot.exists()) return null;
  const invitation = record(invitationSnapshot.val());
  if (invitation.status !== 'ACCEPTED') return null;
  const ownerId = text(invitation.ownerId);
  const submissionId = text(invitation.submissionId);
  if (!ownerId || !submissionId) return null;

  const [submissionSnapshot, draftSnapshot] = await Promise.all([
    db.ref(`users/${ownerId}/manuscripts/${submissionId}`).get(),
    db.ref(`users/${reviewerId}/reviewDrafts/${invitationId}`).get(),
  ]);
  if (!submissionSnapshot.exists()) return null;
  const manuscript = record(submissionSnapshot.val());
  const assignment = record(record(manuscript.reviewerAssignments)[invitationId]);
  if (assignment.reviewerId !== reviewerId || assignment.status !== 'ACCEPTED') return null;
  const storedReport = record(record(manuscript.reviewReports)[invitationId]);
  const report = mapReport(storedReport, timestamp(storedReport.submittedAt));
  const rawDraft = record(draftSnapshot.val());
  const draftScores = scores(rawDraft.scores);
  const draft = draftScores && !report ? {
    scores: draftScores,
    authorComments: text(rawDraft.authorComments),
    editorComments: text(rawDraft.editorComments),
    recommendation: ['ACCEPT', 'MINOR_REVISION', 'MAJOR_REVISION', 'REJECT'].includes(String(rawDraft.recommendation)) ? rawDraft.recommendation as ReviewerReportInput['recommendation'] : 'MINOR_REVISION',
    noConflict: rawDraft.noConflict === true,
    updatedAt: timestamp(rawDraft.updatedAt),
  } : null;
  const files = Object.entries(record(manuscript.files)).map(([id, raw]) => {
    const file = record(raw);
    return { id, fileName: text(file.fileName, 'Manuscript file'), fileSize: Number(file.fileSize) || 0, fileType: text(file.fileType) };
  });
  return {
    id: invitationId,
    submissionId,
    manuscriptNumber: text(manuscript.manuscriptNumber, text(invitation.manuscriptNumber, submissionId)),
    title: text(manuscript.title, text(invitation.title, 'Manuscript review')),
    abstract: text(manuscript.abstract),
    journalName: text(manuscript.journalName, text(invitation.journalName, 'Scholara journal')),
    dueAt: timestamp(invitation.dueAt),
    files,
    draft,
    report,
  };
}

async function getReviewOwner(reviewerId: string, invitationId: string) {
  const db = getFirebaseAdminDatabase();
  const invitationSnapshot = await db.ref(`users/${reviewerId}/reviewInvitations/${invitationId}`).get();
  if (!invitationSnapshot.exists()) return null;
  const invitation = record(invitationSnapshot.val());
  if (invitation.status !== 'ACCEPTED') return null;
  const ownerId = text(invitation.ownerId);
  const submissionId = text(invitation.submissionId);
  if (!ownerId || !submissionId) return null;
  const itemSnapshot = await db.ref(`users/${ownerId}/manuscripts/${submissionId}`).get();
  if (!itemSnapshot.exists()) return null;
  const manuscript = record(itemSnapshot.val());
  const assignment = record(record(manuscript.reviewerAssignments)[invitationId]);
  if (assignment.reviewerId !== reviewerId || assignment.status !== 'ACCEPTED') return null;
  return { db, ownerId, submissionId, manuscript };
}

export async function getAssignedReviewFile(reviewerId: string, invitationId: string, fileId: string) {
  const review = await getReviewOwner(reviewerId, invitationId);
  if (!review) return null;
  const file = record(record(review.manuscript.files)[fileId]);
  const publicId = text(file.storagePublicId);
  const format = text(file.storageFormat);
  return publicId && format ? { publicId, format } : null;
}

export async function saveReviewerDraft(reviewerId: string, invitationId: string, input: ReviewerReportInput) {
  const review = await getReviewOwner(reviewerId, invitationId);
  if (!review) return 'NOT_FOUND' as const;
  if (record(record(review.manuscript.reviewReports)[invitationId]).submittedAt) return 'SUBMITTED' as const;
  await review.db.ref(`users/${reviewerId}/reviewDrafts/${invitationId}`).set({ ...input, updatedAt: Date.now() });
  return 'SAVED' as const;
}

export async function submitReviewerReport(reviewerId: string, invitationId: string, input: ReviewerReportInput) {
  const review = await getReviewOwner(reviewerId, invitationId);
  if (!review) return 'NOT_FOUND' as const;
  const reportRef = review.db.ref(`users/${review.ownerId}/manuscripts/${review.submissionId}`);
  const now = Date.now();
  let editorId = '';
  const transaction = await reportRef.transaction((currentRaw) => {
    if (!currentRaw) return;
    const current = record(currentRaw);
    const assignment = record(record(current.reviewerAssignments)[invitationId]);
    if (assignment.reviewerId !== reviewerId || assignment.status !== 'ACCEPTED') return;
    if (record(current.reviewReports)[invitationId]) return;
    editorId = text(assignment.editorId);
    return {
      ...current,
      reviewReports: {
        ...record(current.reviewReports),
        [invitationId]: { ...input, reviewerId, submittedAt: now },
      },
      reviewerAssignments: {
        ...record(current.reviewerAssignments),
        [invitationId]: { ...assignment, reportStatus: 'SUBMITTED', reportSubmittedAt: now },
      },
      updatedAt: now,
    };
  });
  if (!transaction.committed) return 'SUBMITTED' as const;
  const followups: Promise<unknown>[] = [
    review.db.ref(`users/${reviewerId}/reviewDrafts/${invitationId}`).remove(),
    review.db.ref(`users/${reviewerId}/reviewInvitations/${invitationId}`).update({ reportStatus: 'SUBMITTED', reportSubmittedAt: now }),
  ];
  if (editorId) {
    const notification = review.db.ref(`users/${editorId}/notifications`).push();
    followups.push(notification.set({
      title: 'Reviewer report submitted',
      message: `A reviewer submitted a report for ${text(record(transaction.snapshot.val()).manuscriptNumber, review.submissionId)}.`,
      href: `/dashboard/editor/decisions/${review.submissionId}`,
      isRead: false,
      createdAt: now,
    }));
  }
  const followupResults = await Promise.allSettled(followups);
  if (followupResults.some((result) => result.status === 'rejected')) console.error('A reviewer report follow-up write failed after the report was committed.');
  return 'SUBMITTED' as const;
}
