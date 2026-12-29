import 'server-only';

import { createHash } from 'node:crypto';
import { getFirebaseAdminDatabase, getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import { getEditorialSubmissions, type EditorialSubmission } from '@/lib/data/editor';

export type AdminIssueStatus = 'DRAFT' | 'SCHEDULED' | 'PUBLISHING' | 'PUBLISHED';
export type AdminIssueArticle = Pick<EditorialSubmission, 'id' | 'ownerId' | 'manuscriptNumber' | 'title' | 'journalName' | 'authorName'>;
export type AdminIssue = {
  id: string;
  journalName: string;
  volume: number;
  issue: number;
  title: string;
  status: AdminIssueStatus;
  scheduledAt: number;
  publishedAt: number;
  createdAt: number;
  articles: AdminIssueArticle[];
};
export type IssueCandidate = AdminIssueArticle & { productionStage: string };

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function text(value: unknown, fallback = ''): string { return typeof value === 'string' ? value : fallback; }
function integer(value: unknown): number { return typeof value === 'number' && Number.isInteger(value) ? value : 0; }
function status(value: unknown): AdminIssueStatus {
  return value === 'SCHEDULED' || value === 'PUBLISHING' || value === 'PUBLISHED' ? value : 'DRAFT';
}
function mapIssue(id: string, raw: unknown): AdminIssue {
  const item = object(raw);
  const articles = Array.isArray(item.articles) ? item.articles.map((rawArticle) => {
    const article = object(rawArticle);
    return {
      id: text(article.id), ownerId: text(article.ownerId), manuscriptNumber: text(article.manuscriptNumber),
      title: text(article.title), journalName: text(article.journalName), authorName: text(article.authorName, 'Author'),
    } satisfies AdminIssueArticle;
  }).filter((article) => article.id && article.ownerId) : [];
  return {
    id,
    journalName: text(item.journalName),
    volume: integer(item.volume),
    issue: integer(item.issue),
    title: text(item.title),
    status: status(item.status),
    scheduledAt: integer(item.scheduledAt),
    publishedAt: integer(item.publishedAt),
    createdAt: integer(item.createdAt),
    articles,
  };
}

export async function listAdminIssues() {
  const firestore = getFirebaseAdminFirestore();
  const [issueSnapshot, submissions] = await Promise.all([
    firestore.collection('publicationIssues').get(),
    getEditorialSubmissions({ includePublished: true }),
  ]);
  const issues = issueSnapshot.docs.map((doc) => mapIssue(doc.id, doc.data())).sort((a, b) => b.createdAt - a.createdAt);
  const assigned = new Set(issues.flatMap((issue) => issue.articles.map((article) => article.id)));
  const candidates = submissions.filter((submission) => submission.status === 'ACCEPTED'
    && submission.productionStage === 'READY_TO_PUBLISH'
    && !assigned.has(submission.id))
    .map((submission) => ({
      id: submission.id,
      ownerId: submission.ownerId,
      manuscriptNumber: submission.manuscriptNumber,
      title: submission.title,
      journalName: submission.journalName,
      authorName: submission.authorName,
      productionStage: submission.productionStage ?? 'COPYEDITING',
    }));
  return { issues, candidates };
}

export async function createAdminIssue(input: { adminId: string; journalName: string; volume: number; issue: number; title: string }) {
  const firestore = getFirebaseAdminFirestore();
  const now = Date.now();
  const ref = firestore.collection('publicationIssues').doc();
  const key = createHash('sha256').update(`${input.journalName.trim().toLocaleLowerCase()}|${input.volume}|${input.issue}`).digest('hex');
  const keyRef = firestore.collection('publicationIssueKeys').doc(key);
  const { adminId, ...fields } = input;
  const result = await firestore.runTransaction(async (transaction) => {
    const keySnapshot = await transaction.get(keyRef);
    if (keySnapshot.exists) return false;
    transaction.create(keyRef, { issueId: ref.id, createdAt: now });
    transaction.create(ref, { ...fields, createdBy: adminId, status: 'DRAFT', articles: [], createdAt: now, updatedAt: now });
    return true;
  });
  if (!result) return { result: 'DUPLICATE' as const };
  return { result: 'CREATED' as const, issue: mapIssue(ref.id, { ...input, status: 'DRAFT', articles: [], createdAt: now }) };
}

export async function assignArticleToIssue(input: { adminId: string; issueId: string; submissionId: string }) {
  const firestore = getFirebaseAdminFirestore();
  const submissions = await getEditorialSubmissions();
  const submission = submissions.find((item) => item.id === input.submissionId);
  if (!submission || submission.status !== 'ACCEPTED') return { result: 'ARTICLE_NOT_READY' as const };
  if (submission.productionStage !== 'READY_TO_PUBLISH') return { result: 'ARTICLE_NOT_READY' as const };
  const issueRef = firestore.collection('publicationIssues').doc(input.issueId);
  const assignmentRef = firestore.collection('publicationAssignments').doc(input.submissionId);
  return firestore.runTransaction(async (transaction) => {
    const [issueSnapshot, assignmentSnapshot] = await Promise.all([transaction.get(issueRef), transaction.get(assignmentRef)]);
    if (!issueSnapshot.exists) return { result: 'NOT_FOUND' as const };
    if (assignmentSnapshot.exists) return { result: 'ALREADY_ASSIGNED' as const };
    const issue = mapIssue(issueSnapshot.id, issueSnapshot.data());
    if (issue.status !== 'DRAFT') return { result: 'ISSUE_LOCKED' as const };
    if (issue.journalName !== submission.journalName) return { result: 'JOURNAL_MISMATCH' as const };
    const article: AdminIssueArticle = {
      id: submission.id, ownerId: submission.ownerId, manuscriptNumber: submission.manuscriptNumber,
      title: submission.title, journalName: submission.journalName, authorName: submission.authorName,
    };
    transaction.create(assignmentRef, { issueId: input.issueId, submissionId: submission.id, ownerId: submission.ownerId, assignedBy: input.adminId, assignedAt: Date.now() });
    transaction.update(issueRef, { articles: [...issue.articles, article], updatedAt: Date.now() });
    return { result: 'ASSIGNED' as const };
  });
}

export async function scheduleAdminIssue(input: { issueId: string; scheduledAt: number }) {
  const issueRef = getFirebaseAdminFirestore().collection('publicationIssues').doc(input.issueId);
  return getFirebaseAdminFirestore().runTransaction(async (transaction) => {
    const snapshot = await transaction.get(issueRef);
    if (!snapshot.exists) return { result: 'NOT_FOUND' as const };
    const issue = mapIssue(snapshot.id, snapshot.data());
    if (issue.status !== 'DRAFT') return { result: 'CONFLICT' as const };
    if (!issue.articles.length) return { result: 'EMPTY' as const };
    if (issue.articles.some((article) => article.journalName !== issue.journalName)) return { result: 'JOURNAL_MISMATCH' as const };
    transaction.update(issueRef, { status: 'SCHEDULED', scheduledAt: input.scheduledAt, updatedAt: Date.now() });
    return { result: 'SCHEDULED' as const };
  });
}

export async function publishAdminIssue(input: { issueId: string; adminId: string }) {
  const firestore = getFirebaseAdminFirestore();
  const issueRef = firestore.collection('publicationIssues').doc(input.issueId);
  const claimed = await firestore.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(issueRef);
    if (!snapshot.exists) return { result: 'NOT_FOUND' as const };
    const issue = mapIssue(snapshot.id, snapshot.data());
    if (issue.status === 'PUBLISHED') return { result: 'ALREADY_PUBLISHED' as const, issue };
    if (issue.status !== 'SCHEDULED' && issue.status !== 'PUBLISHING') return { result: 'CONFLICT' as const };
    if (issue.scheduledAt > Date.now()) return { result: 'NOT_DUE' as const };
    if (!issue.articles.length) return { result: 'EMPTY' as const };
    if (issue.status === 'SCHEDULED') transaction.update(issueRef, { status: 'PUBLISHING', publishStartedBy: input.adminId, publishStartedAt: Date.now(), updatedAt: Date.now() });
    return { result: 'CLAIMED' as const, issue };
  });
  if (claimed.result !== 'CLAIMED') return claimed;

  const db = getFirebaseAdminDatabase();
  const now = Date.now();
  for (const article of claimed.issue.articles) {
    const articleRef = db.ref(`users/${article.ownerId}/manuscripts/${article.id}`);
    let changed = false;
    const update = await articleRef.transaction((raw) => {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return;
      const manuscript = raw as Record<string, unknown>;
      const production = object(manuscript.production);
      const publication = object(manuscript.publication);
      if (manuscript.status === 'PUBLISHED' && publication.issueId === input.issueId) { changed = true; return manuscript; }
      if (manuscript.status !== 'ACCEPTED' || production.stage !== 'READY_TO_PUBLISH') return;
      changed = true;
      return {
        ...manuscript,
        status: 'PUBLISHED',
        updatedAt: now,
        publication: { issueId: input.issueId, volume: claimed.issue.volume, issue: claimed.issue.issue, publishedAt: now },
        production: { ...production, stage: 'PUBLISHED', updatedAt: now, updatedBy: input.adminId },
      };
    });
    if (!update.committed || !changed) return { result: 'ARTICLE_CONFLICT' as const, manuscriptNumber: article.manuscriptNumber };
    const notification = db.ref(`users/${article.ownerId}/notifications`).child(`issue-${input.issueId}-${article.id}`);
    await notification.set({ title: 'Your article has been published', message: `${article.manuscriptNumber} is now published in Volume ${claimed.issue.volume}, Issue ${claimed.issue.issue}.`, href: `/dashboard/author/submissions/${article.id}`, isRead: false, createdAt: now });
  }

  await issueRef.update({ status: 'PUBLISHED', publishedAt: now, publishedBy: input.adminId, updatedAt: now });
  return { result: 'PUBLISHED' as const };
}
