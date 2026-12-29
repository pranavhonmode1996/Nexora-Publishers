import 'server-only';

import { getFirebaseAdminDatabase, getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import type { ManuscriptStatus } from '@/lib/data/author';

type RawRecord = Record<string, unknown>;
type EditorAction = 'assign-reviewers' | 'request-changes' | 'desk-reject';
export type EditorialRecommendation = 'ACCEPT' | 'MINOR_REVISION' | 'MAJOR_REVISION' | 'REJECT';
export type EditorialReviewReport = {
  id: string;
  reviewerName: string;
  recommendation: EditorialRecommendation;
  scores: { originality: number; methodology: number; clarity: number; significance: number };
  authorComments: string;
  editorComments: string;
  submittedAt: number;
};
export type EditorialDecisionDraft = { decision: EditorialRecommendation; letter: string; updatedAt: number };
export type EditorialDecisionRecord = EditorialDecisionDraft & { decidedAt: number; editorId: string; status: 'ACCEPTED' | 'REVISION_REQUESTED' | 'REJECTED' };
export type EditorialDecisionData = { submission: EditorialSubmission; reports: EditorialReviewReport[]; draft: EditorialDecisionDraft | null; decision: EditorialDecisionRecord | null };

export type EditorialFile = { id: string; fileName: string; fileSize: number; fileType: string };
export type ProductionStage = 'COPYEDITING' | 'TYPESETTING' | 'AUTHOR_PROOF' | 'READY_TO_PUBLISH' | 'PUBLISHED';

export type EditorialSubmission = {
  id: string;
  ownerId: string;
  manuscriptNumber: string;
  title: string;
  abstract: string;
  authors: string[];
  articleType: string;
  journalName: string;
  status: ManuscriptStatus;
  createdAt: number;
  submittedAt: number;
  updatedAt: number;
  authorName: string;
  authorEmail: string;
  files: EditorialFile[];
  reviewReportCount: number;
  productionStage: ProductionStage | null;
};

export type EligibleReviewer = {
  id: string;
  name: string;
  email: string;
  expertise: string[];
  activeLoad: number;
};

export type ReviewInvitation = {
  id: string;
  submissionId: string;
  manuscriptNumber: string;
  title: string;
  journalName: string;
  authorName: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED';
  reportStatus: 'SUBMITTED' | null;
  editorId: string;
  dueAt: number;
  createdAt: number;
};

function record(value: unknown): RawRecord {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as RawRecord : {};
}

function string(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function timestamp(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function manuscriptStatus(value: unknown): ManuscriptStatus {
  const allowed: ManuscriptStatus[] = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'REVISION_REQUESTED', 'ACCEPTED', 'REJECTED', 'PUBLISHED', 'WITHDRAWN'];
  return typeof value === 'string' && allowed.includes(value as ManuscriptStatus) ? value as ManuscriptStatus : 'DRAFT';
}

function productionStage(value: unknown): ProductionStage | null {
  return ['COPYEDITING', 'TYPESETTING', 'AUTHOR_PROOF', 'READY_TO_PUBLISH', 'PUBLISHED'].includes(String(value))
    ? value as ProductionStage
    : null;
}

function mapSubmission(id: string, ownerId: string, raw: unknown, profileRaw: unknown): EditorialSubmission {
  const item = record(raw);
  const profile = record(profileRaw);
  const files = Object.entries(record(item.files)).map(([fileId, rawFile]) => {
    const file = record(rawFile);
    return {
      id: fileId,
      fileName: string(file.fileName, 'Manuscript file'),
      fileSize: Number(file.fileSize) || 0,
      fileType: string(file.fileType),
    };
  });
  return {
    id,
    ownerId,
    manuscriptNumber: string(item.manuscriptNumber, id),
    title: string(item.title, 'Untitled manuscript'),
    abstract: string(item.abstract),
    authors: Array.isArray(item.authors) ? item.authors.filter((value): value is string => typeof value === 'string') : [],
    articleType: string(item.articleType, 'Research Article'),
    journalName: string(item.journalName, 'Journal not specified'),
    status: manuscriptStatus(item.status),
    createdAt: timestamp(item.createdAt),
    submittedAt: timestamp(item.submittedAt),
    updatedAt: timestamp(item.updatedAt),
    authorName: string(profile.name, 'Author'),
    authorEmail: string(profile.email),
    files,
    reviewReportCount: Object.keys(record(item.reviewReports)).length,
    productionStage: productionStage(record(item.production).stage),
  };
}

function visibleInEditorialPipeline(submission: EditorialSubmission, includePublished = false) {
  return ['SUBMITTED', 'UNDER_REVIEW', 'REVISION_REQUESTED', 'ACCEPTED', 'REJECTED'].includes(submission.status)
    || (includePublished && submission.status === 'PUBLISHED');
}

async function getUsersSnapshot() {
  return getFirebaseAdminDatabase().ref('users').get();
}

export async function getEditorialSubmissions(options: { includePublished?: boolean } = {}): Promise<EditorialSubmission[]> {
  const snapshot = await getUsersSnapshot();
  const users = record(snapshot.val());
  const ownersWithSubmissions = Object.entries(users).filter(([, rawUser]) => Object.keys(record(record(rawUser).manuscripts)).length > 0);
  const profiles = await Promise.all(ownersWithSubmissions.map(async ([ownerId]) => {
    const profileSnapshot = await getFirebaseAdminFirestore().collection('users').doc(ownerId).get();
    return [ownerId, record(profileSnapshot.data()?.profile)] as const;
  }));
  const profilesByOwner = new Map(profiles);
  const submissions: EditorialSubmission[] = [];
  for (const [ownerId, rawUser] of ownersWithSubmissions) {
    const user = record(rawUser);
    const profile = profilesByOwner.get(ownerId) ?? {};
    for (const [id, rawSubmission] of Object.entries(record(user.manuscripts))) {
      const submission = mapSubmission(id, ownerId, rawSubmission, profile);
      if (visibleInEditorialPipeline(submission, options.includePublished)) submissions.push(submission);
    }
  }
  return submissions.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getEditorialSubmission(id: string): Promise<EditorialSubmission | null> {
  const submissions = await getEditorialSubmissions();
  return submissions.find((item) => item.id === id || item.manuscriptNumber === id) ?? null;
}

const EDITORIAL_RECOMMENDATIONS: EditorialRecommendation[] = ['ACCEPT', 'MINOR_REVISION', 'MAJOR_REVISION', 'REJECT'];

function editorialRecommendation(value: unknown): EditorialRecommendation | null {
  return typeof value === 'string' && EDITORIAL_RECOMMENDATIONS.includes(value as EditorialRecommendation) ? value as EditorialRecommendation : null;
}

function mapDecisionDraft(value: unknown): EditorialDecisionDraft | null {
  const raw = record(value);
  const decision = editorialRecommendation(raw.decision);
  if (!decision) return null;
  return { decision, letter: string(raw.letter), updatedAt: timestamp(raw.updatedAt) };
}

export async function getEditorialDecisionData(id: string): Promise<EditorialDecisionData | null> {
  const submission = await getEditorialSubmission(id);
  if (!submission) return null;
  const users = record((await getUsersSnapshot()).val());
  const author = record(users[submission.ownerId]);
  const manuscript = record(record(author.manuscripts)[submission.id]);
  const rawReports = Object.entries(record(manuscript.reviewReports));
  const reviewerIds = [...new Set(rawReports.map(([, raw]) => string(record(raw).reviewerId)).filter(Boolean))];
  const reviewerProfiles = await Promise.all(reviewerIds.map(async (reviewerId) => {
    const profileSnapshot = await getFirebaseAdminFirestore().collection('users').doc(reviewerId).get();
    return [reviewerId, record(profileSnapshot.data()?.profile)] as const;
  }));
  const profilesByReviewer = new Map(reviewerProfiles);
  const reports = rawReports.flatMap(([reportId, raw]) => {
    const item = record(raw);
    const scores = record(item.scores);
    const recommendation = editorialRecommendation(item.recommendation);
    if (!recommendation || !timestamp(item.submittedAt)) return [];
    const reviewerId = string(item.reviewerId);
    const reviewer = profilesByReviewer.get(reviewerId) ?? {};
    return [{
      id: reportId,
      reviewerName: string(reviewer.name, 'Reviewer'),
      recommendation,
      scores: {
        originality: Number(scores.originality) || 0,
        methodology: Number(scores.methodology) || 0,
        clarity: Number(scores.clarity) || 0,
        significance: Number(scores.significance) || 0,
      },
      authorComments: string(item.authorComments),
      editorComments: string(item.editorComments),
      submittedAt: timestamp(item.submittedAt),
    } satisfies EditorialReviewReport];
  }).sort((a, b) => a.submittedAt - b.submittedAt);
  const rawDecision = record(manuscript.editorialDecision);
  const draft = mapDecisionDraft(manuscript.editorialDecisionDraft);
  const decisionRecommendation = editorialRecommendation(rawDecision.decision);
  const validStatus = ['ACCEPTED', 'REVISION_REQUESTED', 'REJECTED'].includes(string(rawDecision.status));
  const decision = decisionRecommendation && validStatus && string(rawDecision.letter).trim() ? {
    decision: decisionRecommendation,
    letter: string(rawDecision.letter),
    updatedAt: timestamp(rawDecision.decidedAt),
    decidedAt: timestamp(rawDecision.decidedAt),
    editorId: string(rawDecision.editorId),
    status: string(rawDecision.status) as EditorialDecisionRecord['status'],
  } : null;
  return { submission, reports, draft, decision };
}

function decisionStatus(decision: EditorialRecommendation): EditorialDecisionRecord['status'] {
  if (decision === 'ACCEPT') return 'ACCEPTED';
  if (decision === 'REJECT') return 'REJECTED';
  return 'REVISION_REQUESTED';
}

function decisionLabel(decision: EditorialRecommendation) {
  return ({ ACCEPT: 'Accept', MINOR_REVISION: 'Minor revision', MAJOR_REVISION: 'Major revision', REJECT: 'Reject' } as const)[decision];
}

export async function saveEditorialDecisionDraft(input: { submissionId: string; editorId: string; decision: EditorialRecommendation; letter: string }) {
  const submission = await getEditorialSubmission(input.submissionId);
  if (!submission) return 'NOT_FOUND' as const;
  const ref = getFirebaseAdminDatabase().ref(`users/${submission.ownerId}/manuscripts/${submission.id}`);
  const now = Date.now();
  const transaction = await ref.transaction((raw) => {
    if (!raw) return;
    const current = record(raw);
    if (current.status !== 'UNDER_REVIEW' || current.editorialDecision) return;
    return { ...current, updatedAt: now, editorialDecisionDraft: { decision: input.decision, letter: input.letter.trim(), editorId: input.editorId, updatedAt: now } };
  });
  return transaction.committed ? 'SAVED' as const : 'STALE_STATUS' as const;
}

export async function recordEditorialDecision(input: { submissionId: string; editorId: string; decision: EditorialRecommendation; letter: string }) {
  const decisionData = await getEditorialDecisionData(input.submissionId);
  if (!decisionData) return 'NOT_FOUND' as const;
  if (decisionData.decision) return 'ALREADY_DECIDED' as const;
  if (!decisionData.reports.length) return 'NO_REPORTS' as const;
  const { submission } = decisionData;
  const db = getFirebaseAdminDatabase();
  const ref = db.ref(`users/${submission.ownerId}/manuscripts/${submission.id}`);
  const historyRef = ref.child('statusHistory').push();
  const now = Date.now();
  const nextStatus = decisionStatus(input.decision);
  const transaction = await ref.transaction((raw) => {
    if (!raw) return;
    const current = record(raw);
    if (current.editorialDecision || current.status !== 'UNDER_REVIEW' || !Object.keys(record(current.reviewReports)).length) return;
    return {
      ...current,
      status: nextStatus,
      decisionAt: now,
      updatedAt: now,
      editorialDecision: { decision: input.decision, status: nextStatus, letter: input.letter.trim(), editorId: input.editorId, decidedAt: now },
      editorialDecisionDraft: null,
      statusHistory: {
        ...record(current.statusHistory),
        [historyRef.key]: {
          fromStatus: 'UNDER_REVIEW',
          toStatus: nextStatus,
          note: `Editorial decision recorded: ${decisionLabel(input.decision)}.`,
          changedById: input.editorId,
          createdAt: now,
        },
      },
    };
  });
  if (!transaction.committed) return 'STALE_STATUS' as const;

  const notification = db.ref(`users/${submission.ownerId}/notifications`).push();
  const notificationResult = await notification.set({
    title: 'Editorial decision recorded',
    message: `A decision has been recorded for ${submission.manuscriptNumber}: ${decisionLabel(input.decision)}. Open your submission details to read the decision letter.`,
    href: `/dashboard/author/submissions/${submission.id}`,
    isRead: false,
    createdAt: now,
  }).then(() => true, () => false);
  if (!notificationResult) console.error('Editorial decision was saved, but its author notification could not be written.');
  return 'RECORDED' as const;
}

export async function getEditorialStorageFile(submissionId: string, fileId: string) {
  const users = record((await getUsersSnapshot()).val());
  for (const [ownerId, rawUser] of Object.entries(users)) {
    const manuscript = record(record(rawUser).manuscripts);
    const candidate = Object.entries(manuscript).find(([id, raw]) => (id === submissionId || string(record(raw).manuscriptNumber) === submissionId));
    if (!candidate) continue;
    const [id, raw] = candidate;
    const file = record(record(record(raw).files)[fileId]);
    if (!file.storagePublicId || !file.storageFormat) return null;
    return {
      ownerId,
      submissionId: id,
      publicId: string(file.storagePublicId),
      format: string(file.storageFormat),
    };
  }
  return null;
}

export async function getEligibleReviewers(): Promise<EligibleReviewer[]> {
  const reviewerProfiles = await getFirebaseAdminFirestore().collection('users')
    .where('profile.requestedRole', '==', 'REVIEWER').get();
  const reviewers = await Promise.all(reviewerProfiles.docs.map(async (profileDocument) => {
    const id = profileDocument.id;
    const profile = record(profileDocument.data().profile);
    const userSnapshot = await getFirebaseAdminDatabase().ref(`users/${id}`).get();
    const user = record(userSnapshot.val());
    const invitations = record(user.reviewInvitations);
    const activeLoad = Object.values(invitations).filter((value) => record(value).status === 'ACCEPTED').length;
    const expertise = Array.isArray(profile.interests)
      ? profile.interests.filter((value): value is string => typeof value === 'string').slice(0, 8)
      : [];
    return {
      id,
      name: string(profile.name, 'Reviewer'),
      email: string(profile.email),
      expertise,
      activeLoad,
    } satisfies EligibleReviewer;
  }));
  return reviewers.sort((a, b) => a.activeLoad - b.activeLoad || a.name.localeCompare(b.name));
}

export async function actOnEditorialSubmission(input: {
  submissionId: string;
  editorId: string;
  action: EditorAction;
  note?: string;
  reviewerIds?: string[];
  dueAt?: number;
}) {
  const db = getFirebaseAdminDatabase();
  const [submission, reviewers] = await Promise.all([getEditorialSubmission(input.submissionId), getEligibleReviewers()]);
  if (!submission) return { kind: 'NOT_FOUND' as const };

  const note = input.note?.trim().slice(0, 2000) || '';
  let nextStatus: ManuscriptStatus;
  if (input.action === 'desk-reject') nextStatus = 'REJECTED';
  else if (input.action === 'request-changes') nextStatus = 'REVISION_REQUESTED';
  else nextStatus = 'UNDER_REVIEW';

  if (input.action !== 'assign-reviewers' && note.length < 10) return { kind: 'INVALID_NOTE' as const };
  if (input.action === 'assign-reviewers') {
    const ids = [...new Set(input.reviewerIds ?? [])];
    if (!ids.length || ids.length > 5 || ids.some((id) => !reviewers.some((reviewer) => reviewer.id === id))) {
      return { kind: 'INVALID_REVIEWERS' as const };
    }
    if (!input.dueAt || input.dueAt < Date.now() + 24 * 60 * 60 * 1000 || input.dueAt > Date.now() + 90 * 24 * 60 * 60 * 1000) {
      return { kind: 'INVALID_DEADLINE' as const };
    }
  }

  const itemRef = db.ref(`users/${submission.ownerId}/manuscripts/${submission.id}`);
  const historyRef = itemRef.child('statusHistory').push();
  const now = Date.now();
  const selectedReviewers = input.action === 'assign-reviewers'
    ? reviewers.filter((reviewer) => new Set(input.reviewerIds).has(reviewer.id))
    : [];
  const invitations = selectedReviewers.map((reviewer) => ({ reviewer, id: db.ref(`users/${reviewer.id}/reviewInvitations`).push().key! }));
  let previousStatus: ManuscriptStatus | null = null;
  const transaction = await itemRef.transaction((currentRaw) => {
    if (!currentRaw) return;
    const current = record(currentRaw);
    const currentStatus = manuscriptStatus(current.status);
    if (input.action === 'assign-reviewers') {
      if (!['SUBMITTED', 'UNDER_REVIEW'].includes(currentStatus)) return;
    } else if (currentStatus !== 'SUBMITTED') {
      return;
    }
    previousStatus = currentStatus;
    const currentHistory = record(current.statusHistory);
    const currentAssignments = record(current.reviewerAssignments);
    const assignments = { ...currentAssignments };
    for (const { reviewer, id } of invitations) {
      assignments[id] = { reviewerId: reviewer.id, reviewerName: reviewer.name, status: 'PENDING', dueAt: input.dueAt, invitationId: id, editorId: input.editorId, createdAt: now };
    }
    return {
      ...current,
      status: nextStatus,
      updatedAt: now,
      ...(input.action === 'assign-reviewers' ? { reviewerAssignments: assignments } : {}),
      statusHistory: {
        ...currentHistory,
        [historyRef.key]: {
          fromStatus: currentStatus,
          toStatus: nextStatus,
          note: input.action === 'assign-reviewers' ? `Reviewer invitations sent (${selectedReviewers.length}).` : note,
          changedById: input.editorId,
          createdAt: now,
        },
      },
    };
  });
  if (!transaction.committed || !previousStatus) return { kind: 'STALE_STATUS' as const };

  const updates: Record<string, unknown> = {};
  const authorNotification = db.ref(`users/${submission.ownerId}/notifications`).push();
  updates[`users/${submission.ownerId}/notifications/${authorNotification.key}`] = {
    title: input.action === 'assign-reviewers' ? 'Review has started' : input.action === 'request-changes' ? 'Revision requested' : 'Submission declined',
    message: input.action === 'assign-reviewers'
      ? `Reviewers have been invited for ${submission.manuscriptNumber}.`
      : input.action === 'request-changes'
        ? `The editor requested changes for ${submission.manuscriptNumber}. ${note}`
        : `The editor declined ${submission.manuscriptNumber}. ${note}`,
    href: `/dashboard/author/submissions/${submission.id}`,
    isRead: false,
    createdAt: now,
  };
  for (const { reviewer, id } of invitations) {
    updates[`users/${reviewer.id}/reviewInvitations/${id}`] = {
      submissionId: submission.id,
      ownerId: submission.ownerId,
      manuscriptNumber: submission.manuscriptNumber,
      title: submission.title,
      journalName: submission.journalName,
      authorName: submission.authorName,
      editorId: input.editorId,
      status: 'PENDING',
      dueAt: input.dueAt,
      createdAt: now,
    };
    const notification = db.ref(`users/${reviewer.id}/notifications`).push();
    updates[`users/${reviewer.id}/notifications/${notification.key}`] = {
      title: 'Peer review invitation',
      message: `You are invited to review ${submission.manuscriptNumber}: ${submission.title}`,
      href: '/dashboard/reviewer#invitations',
      isRead: false,
      createdAt: now,
    };
  }
  await db.ref().update(updates);
  return { kind: 'UPDATED' as const, status: nextStatus };
}

export async function getReviewerInvitations(reviewerId: string): Promise<ReviewInvitation[]> {
  const snapshot = await getFirebaseAdminDatabase().ref(`users/${reviewerId}/reviewInvitations`).get();
  return Object.entries(record(snapshot.val())).map(([id, raw]) => {
    const item = record(raw);
    const status: ReviewInvitation['status'] = item.status === 'ACCEPTED' || item.status === 'DECLINED' ? item.status : 'PENDING';
    return {
      id,
      submissionId: string(item.submissionId),
      manuscriptNumber: string(item.manuscriptNumber),
      title: string(item.title, 'Manuscript review invitation'),
      journalName: string(item.journalName, 'Scholara journal'),
      authorName: string(item.authorName, 'Author'),
      status,
      reportStatus: item.reportStatus === 'SUBMITTED' ? 'SUBMITTED' as const : null,
      editorId: string(item.editorId),
      dueAt: timestamp(item.dueAt),
      createdAt: timestamp(item.createdAt),
    };
  }).sort((a, b) => b.createdAt - a.createdAt);
}

export async function respondToReviewInvitation(reviewerId: string, invitationId: string, response: 'ACCEPTED' | 'DECLINED') {
  const db = getFirebaseAdminDatabase();
  const invitationRef = db.ref(`users/${reviewerId}/reviewInvitations/${invitationId}`);
  let ownerId = '';
  let submissionId = '';
  let editorId = '';
  const now = Date.now();
  const transaction = await invitationRef.transaction((raw) => {
    if (!raw || record(raw).status !== 'PENDING') return;
    const invitation = record(raw);
    ownerId = string(invitation.ownerId);
    submissionId = string(invitation.submissionId);
    editorId = string(invitation.editorId);
    return { ...invitation, status: response, respondedAt: now };
  });
  if (!transaction.committed || !ownerId || !submissionId) return false;

  const dbUpdates: Record<string, unknown> = {};
  dbUpdates[`users/${ownerId}/manuscripts/${submissionId}/reviewerAssignments/${invitationId}/status`] = response;
  dbUpdates[`users/${ownerId}/manuscripts/${submissionId}/reviewerAssignments/${invitationId}/respondedAt`] = now;
  const authorNotification = db.ref(`users/${ownerId}/notifications`).push();
  dbUpdates[`users/${ownerId}/notifications/${authorNotification.key}`] = {
    title: response === 'ACCEPTED' ? 'Reviewer accepted invitation' : 'Reviewer declined invitation',
    message: `A reviewer ${response === 'ACCEPTED' ? 'accepted' : 'declined'} the invitation for ${string(record(transaction.snapshot.val()).manuscriptNumber, submissionId)}.`,
    href: `/dashboard/author/submissions/${submissionId}`,
    isRead: false,
    createdAt: now,
  };
  if (editorId) {
    const editorNotification = db.ref(`users/${editorId}/notifications`).push();
    dbUpdates[`users/${editorId}/notifications/${editorNotification.key}`] = {
      title: response === 'ACCEPTED' ? 'Reviewer accepted invitation' : 'Reviewer declined invitation',
      message: `A reviewer ${response === 'ACCEPTED' ? 'accepted' : 'declined'} the invitation for ${string(record(transaction.snapshot.val()).manuscriptNumber, submissionId)}.`,
      href: `/dashboard/editor/triage/${submissionId}`,
      isRead: false,
      createdAt: now,
    };
  }
  await db.ref().update(dbUpdates);
  return true;
}
