import 'server-only';

import { getFirebaseAdminDatabase, getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import { deletePrivateRawAsset } from '@/lib/storage/cloudinary';

export const MANUSCRIPT_STATUSES = [
  'DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'REVISION_REQUESTED', 'ACCEPTED', 'REJECTED', 'PUBLISHED', 'WITHDRAWN',
] as const;
export type ManuscriptStatus = (typeof MANUSCRIPT_STATUSES)[number];
export type SortOption = 'updatedAt_desc' | 'updatedAt_asc' | 'submittedAt_desc' | 'submittedAt_asc' | 'title_asc' | 'title_desc';

export type AuthorManuscript = {
  id: string;
  manuscriptNumber: string;
  title: string;
  abstract: string;
  keywords: string[];
  articleType: string;
  status: ManuscriptStatus;
  journalId: string;
  journalName: string;
  createdAt: number;
  updatedAt: number;
  submittedAt: number | null;
  decisionAt: number | null;
  editorialDecision: AuthorEditorialDecision | null;
  membershipId: string;
  language: string;
  requirements: boolean[];
  authors: string[];
  files: AuthorManuscriptFile[];
  history: AuthorActivity[];
};

export type AuthorEditorialDecision = {
  decision: 'ACCEPT' | 'MINOR_REVISION' | 'MAJOR_REVISION' | 'REJECT';
  status: 'ACCEPTED' | 'REVISION_REQUESTED' | 'REJECTED';
  letter: string;
  decidedAt: number;
};

export type AuthorManuscriptFile = {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  version: number;
  uploadedAt: number;
  storageProvider: 'cloudinary';
  storagePublicId: string;
  storageResourceType: 'raw';
  storageDeliveryType: 'authenticated';
  storageFormat: string;
};

export type AuthorActivity = {
  id: string;
  manuscriptId: string;
  manuscriptNumber: string;
  title: string;
  fromStatus: ManuscriptStatus | null;
  toStatus: ManuscriptStatus;
  note: string;
  changedById: string;
  createdAt: number;
};

export type AuthorNotification = {
  id: string;
  title: string;
  message: string;
  href: string | null;
  isRead: boolean;
  createdAt: number;
};

export type AuthorTask = {
  id: string;
  title: string;
  dueLabel: string;
  href: string;
};

export type AuthorSubmissionFilters = {
  page?: number;
  pageSize?: number;
  status?: ManuscriptStatus | 'ALL';
  search?: string;
  sort?: SortOption;
};

const VALID_STATUSES = new Set<string>(MANUSCRIPT_STATUSES);
const DEFAULT_SORT: SortOption = 'updatedAt_desc';
const DEFAULT_JOURNALS = [
  { id: 'journal-of-cancer-research-reviews-reports', name: 'Journal of Cancer Research Reviews & Reports' },
  { id: 'cardiovascular-horizons-trials', name: 'Cardiovascular Horizons & Trials' },
  { id: 'applied-neural-engineering', name: 'Applied Neural Engineering' },
  { id: 'earth-climate-systems', name: 'Earth & Climate Systems' },
];

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function time(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

function status(value: unknown): ManuscriptStatus {
  return typeof value === 'string' && VALID_STATUSES.has(value) ? value as ManuscriptStatus : 'DRAFT';
}

function mapFiles(value: unknown): AuthorManuscriptFile[] {
  return Object.entries(record(value)).map(([id, raw]) => {
    const file = record(raw);
    return {
      id,
      fileName: text(file.fileName),
      fileType: text(file.fileType),
      fileSize: Number(file.fileSize) || 0,
      version: Number(file.version) || 1,
      uploadedAt: time(file.uploadedAt),
      storageProvider: 'cloudinary' as const,
      storagePublicId: text(file.storagePublicId),
      storageResourceType: 'raw' as const,
      storageDeliveryType: 'authenticated' as const,
      storageFormat: text(file.storageFormat),
    };
  }).sort((a, b) => b.uploadedAt - a.uploadedAt);
}

function mapHistory(value: unknown, manuscript: Pick<AuthorManuscript, 'id' | 'manuscriptNumber' | 'title'>): AuthorActivity[] {
  return Object.entries(record(value)).map(([id, raw]) => {
    const event = record(raw);
    const from = typeof event.fromStatus === 'string' && VALID_STATUSES.has(event.fromStatus) ? event.fromStatus as ManuscriptStatus : null;
    return {
      id,
      manuscriptId: manuscript.id,
      manuscriptNumber: manuscript.manuscriptNumber,
      title: manuscript.title,
      fromStatus: from,
      toStatus: status(event.toStatus),
      note: text(event.note),
      changedById: text(event.changedById),
      createdAt: time(event.createdAt),
    };
  }).sort((a, b) => b.createdAt - a.createdAt);
}

function mapManuscript(id: string, raw: unknown, journalNames: Map<string, string>): AuthorManuscript {
  const item = record(raw);
  const manuscriptNumber = text(item.manuscriptNumber, id);
  const title = text(item.title, 'Untitled manuscript');
  const journalId = text(item.journalId);
  const rawDecision = record(item.editorialDecision);
  const validDecision = ['ACCEPT', 'MINOR_REVISION', 'MAJOR_REVISION', 'REJECT'].includes(text(rawDecision.decision));
  const validDecisionStatus = ['ACCEPTED', 'REVISION_REQUESTED', 'REJECTED'].includes(text(rawDecision.status));
  const editorialDecision: AuthorEditorialDecision | null = validDecision && validDecisionStatus && text(rawDecision.letter).trim() ? {
    decision: text(rawDecision.decision) as AuthorEditorialDecision['decision'],
    status: text(rawDecision.status) as AuthorEditorialDecision['status'],
    letter: text(rawDecision.letter),
    decidedAt: time(rawDecision.decidedAt),
  } : null;
  const base = {
    id,
    manuscriptNumber,
    title,
    abstract: text(item.abstract),
    keywords: Array.isArray(item.keywords) ? item.keywords.filter((word): word is string => typeof word === 'string') : [],
    articleType: text(item.articleType, 'Research Article'),
    status: status(item.status),
    journalId,
    journalName: text(item.journalName, journalNames.get(journalId) || 'Journal not specified'),
    createdAt: time(item.createdAt),
    updatedAt: time(item.updatedAt, time(item.createdAt)),
    submittedAt: item.submittedAt == null ? null : time(item.submittedAt),
    decisionAt: item.decisionAt == null ? null : time(item.decisionAt),
    editorialDecision,
    membershipId: text(item.membershipId),
    language: text(item.language),
    requirements: Array.isArray(item.requirements) ? item.requirements.map(Boolean) : [],
    authors: Array.isArray(item.authors) ? item.authors.filter((author): author is string => typeof author === 'string') : [],
    files: mapFiles(item.files),
    history: [] as AuthorActivity[],
  };
  return { ...base, history: mapHistory(item.statusHistory, base) };
}

async function getJournalNames() {
  const snapshot = await getFirebaseAdminDatabase().ref('journals').get();
  const items = Object.entries(record(snapshot.val())).map(([id, value]) => [id, text(record(value).name, id)] as const);
  return new Map(items.length ? items : DEFAULT_JOURNALS.map(({ id, name }) => [id, name] as const));
}

async function getManuscriptsMap(userId: string) {
  const db = getFirebaseAdminDatabase();
  const [itemsSnapshot, journals] = await Promise.all([
    db.ref(`users/${userId}/manuscripts`).get(),
    getJournalNames(),
  ]);
  return Object.entries(record(itemsSnapshot.val())).map(([id, value]) => mapManuscript(id, value, journals));
}

export async function getAuthorProfile(userId: string) {
  const snapshot = await getFirebaseAdminFirestore().collection('users').doc(userId).get();
  const profile = record(snapshot.data()?.profile);
  return {
    name: text(profile.name),
    username: text(profile.username),
    email: text(profile.email),
    affiliation: text(profile.affiliation),
    avatarUrl: text(profile.avatarUrl),
  };
}

export async function getAuthorStats(userId: string) {
  const items = await getManuscriptsMap(userId);
  return {
    total: items.length,
    active: items.filter((item) => ['SUBMITTED', 'UNDER_REVIEW', 'REVISION_REQUESTED', 'ACCEPTED'].includes(item.status)).length,
    underReview: items.filter((item) => item.status === 'UNDER_REVIEW').length,
    revisionRequested: items.filter((item) => item.status === 'REVISION_REQUESTED').length,
    accepted: items.filter((item) => item.status === 'ACCEPTED').length,
    published: items.filter((item) => item.status === 'PUBLISHED').length,
    drafts: items.filter((item) => item.status === 'DRAFT').length,
  };
}

export async function getRecentSubmissions(userId: string, limit = 5) {
  const items = await getManuscriptsMap(userId);
  return items.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, Math.max(0, Math.min(50, limit)));
}

export async function getAuthorSubmissions(userId: string, filters: AuthorSubmissionFilters = {}) {
  const page = Math.max(1, Math.floor(filters.page || 1));
  const pageSize = Math.max(1, Math.min(50, Math.floor(filters.pageSize || 10)));
  const query = filters.search?.trim().toLocaleLowerCase() || '';
  const selectedStatus = filters.status && filters.status !== 'ALL' ? filters.status : null;
  const sort = filters.sort && ['updatedAt_desc', 'updatedAt_asc', 'submittedAt_desc', 'submittedAt_asc', 'title_asc', 'title_desc'].includes(filters.sort)
    ? filters.sort
    : DEFAULT_SORT;

  let items = await getManuscriptsMap(userId);
  if (selectedStatus) items = items.filter((item) => item.status === selectedStatus);
  if (query) items = items.filter((item) => `${item.title}\n${item.manuscriptNumber}`.toLocaleLowerCase().includes(query));
  const [field, direction] = sort.split('_') as [keyof AuthorManuscript, 'asc' | 'desc'];
  items.sort((a, b) => {
    const left = a[field];
    const right = b[field];
    const comparison = typeof left === 'string' && typeof right === 'string' ? left.localeCompare(right) : Number(left || 0) - Number(right || 0);
    return direction === 'asc' ? comparison : -comparison;
  });

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);
  return { items: items.slice((currentPage - 1) * pageSize, currentPage * pageSize), total, totalPages, page: currentPage, pageSize };
}

export async function getAuthorNotifications(userId: string, limit = 8) {
  const snapshot = await getFirebaseAdminDatabase().ref(`users/${userId}/notifications`).get();
  return Object.entries(record(snapshot.val())).map(([id, raw]) => {
    const value = record(raw);
    const href = text(value.href);
    return {
      id,
      title: text(value.title),
      message: text(value.message),
      href: href.startsWith('/') && !href.startsWith('//') ? href : null,
      isRead: Boolean(value.isRead),
      createdAt: time(value.createdAt),
    } satisfies AuthorNotification;
  }).sort((a, b) => b.createdAt - a.createdAt).slice(0, Math.max(0, Math.min(50, limit)));
}

export async function getUnreadCount(userId: string) {
  const snapshot = await getFirebaseAdminDatabase().ref(`users/${userId}/notifications`).get();
  return Object.values(record(snapshot.val())).filter((value) => !Boolean(record(value).isRead)).length;
}

export async function getActivityTimeline(userId: string, limit = 10) {
  const items = await getManuscriptsMap(userId);
  return items.flatMap((item) => item.history).sort((a, b) => b.createdAt - a.createdAt).slice(0, Math.max(0, Math.min(50, limit)));
}

export async function getAuthorMembership(userId: string) {
  const firestore = getFirebaseAdminFirestore();
  const userSnapshot = await firestore.collection('users').doc(userId).get();
  const user = record(userSnapshot.data());
  const membershipRef = text(record(user.membership).activeMembershipId);
  if (membershipRef) {
    const membershipSnapshot = await firestore.collection('memberships').doc(membershipRef).get();
    if (membershipSnapshot.exists) {
      const value = record(membershipSnapshot.data());
      return {
        id: text(value.membershipId),
        planName: text(value.planName),
        status: text(value.status),
        expiresAt: time(value.expiresAt),
        benefits: Array.isArray(value.benefits) ? value.benefits.filter((item): item is string => typeof item === 'string') : [],
      };
    }
  }

  // Keep older memberships visible while records are migrated from Realtime Database.
  const snapshot = await getFirebaseAdminDatabase().ref(`users/${userId}/membership`).get();
  if (!snapshot.exists()) return null;
  const value = record(snapshot.val());
  return {
    id: text(value.id),
    planName: text(value.planName),
    status: text(value.status),
    expiresAt: time(value.expiresAt),
    benefits: Array.isArray(value.benefits) ? value.benefits.filter((item): item is string => typeof item === 'string') : [],
  };
}

export async function getAuthorTasks(userId: string): Promise<AuthorTask[]> {
  const snapshot = await getFirebaseAdminDatabase().ref(`users/${userId}/authorTasks`).get();
  return Object.entries(record(snapshot.val())).map(([id, raw]) => {
    const value = record(raw);
    const path = text(value.href);
    return {
      id,
      title: text(value.title),
      dueLabel: text(value.dueLabel),
      href: path.startsWith('/') && !path.startsWith('//') ? path : '/dashboard/author',
    };
  }).filter((task) => task.title).slice(0, 8);
}

export async function getAuthorSubmission(userId: string, submissionId: string) {
  const db = getFirebaseAdminDatabase();
  const [snapshot, journals] = await Promise.all([
    db.ref(`users/${userId}/manuscripts/${submissionId}`).get(),
    getJournalNames(),
  ]);
  if (!snapshot.exists()) return null;
  return mapManuscript(submissionId, snapshot.val(), journals);
}

export type SaveAuthorDraftInput = {
  draftId?: string;
  journalName: string;
  articleType: string;
  membershipId: string;
  language: string;
  requirements: boolean[];
  title: string;
  abstract: string;
  keywords: string[];
  authors: string[];
};

export async function saveAuthorDraft(userId: string, input: SaveAuthorDraftInput) {
  const db = getFirebaseAdminDatabase();
  const journalSnapshot = await db.ref('journals').get();
  const storedJournals = Object.entries(record(journalSnapshot.val())).filter(([, raw]) => {
    const journal = record(raw);
    return journal.isActive !== false;
  });
  const journalEntry = storedJournals.find(([, raw]) => text(record(raw).name).toLocaleLowerCase() === input.journalName.toLocaleLowerCase());
  const defaultJournal = DEFAULT_JOURNALS.find(({ name }) => name.toLocaleLowerCase() === input.journalName.toLocaleLowerCase());
  const journalId = journalEntry?.[0] || defaultJournal?.id;
  const journalName = journalEntry ? text(record(journalEntry[1]).name) : defaultJournal?.name;
  if (!journalId || !journalName) throw new Error('Choose an available journal.');
  const itemRef = input.draftId
    ? db.ref(`users/${userId}/manuscripts/${input.draftId}`)
    : db.ref(`users/${userId}/manuscripts`).push();
  if (!itemRef.key) throw new Error('Could not allocate a draft identifier.');
  let manuscriptNumber = `NXP-${new Date().getUTCFullYear()}-${itemRef.key.slice(-6).toUpperCase()}`;
  const currentSnapshot = await itemRef.get();
  if (currentSnapshot.exists()) {
    const current = record(currentSnapshot.val());
    if (status(current.status) !== 'DRAFT') throw new Error('Only draft manuscripts can be edited.');
    manuscriptNumber = text(current.manuscriptNumber, manuscriptNumber);
  }
  const now = Date.now();
  const currentValue = record(currentSnapshot.val());
  const value = {
    ...currentValue,
    manuscriptNumber,
    title: input.title.trim(),
    abstract: input.abstract.trim(),
    keywords: input.keywords.map((keyword) => keyword.trim()).filter(Boolean),
    articleType: input.articleType,
    status: 'DRAFT' satisfies ManuscriptStatus,
    journalId,
    journalName,
    membershipId: input.membershipId.trim(),
    language: input.language,
    requirements: input.requirements,
    authors: input.authors.map((author) => author.trim()).filter(Boolean),
    createdAt: time(currentValue.createdAt, now),
    updatedAt: now,
    submittedAt: currentValue.submittedAt ?? null,
    decisionAt: currentValue.decisionAt ?? null,
    files: record(currentValue.files),
    statusHistory: record(currentValue.statusHistory),
  };
  await itemRef.set(value);
  return mapManuscript(itemRef.key, value, new Map([[journalId, journalName]]));
}

export async function addAuthorManuscriptFile(userId: string, submissionId: string, input: Omit<AuthorManuscriptFile, 'id'>) {
  const db = getFirebaseAdminDatabase();
  const ref = db.ref(`users/${userId}/manuscripts/${submissionId}`);
  const snapshot = await ref.get();
  if (!snapshot.exists()) return null;
  const current = record(snapshot.val());
  if (status(current.status) !== 'DRAFT') return null;
  const fileRef = ref.child('files').push();
  if (!fileRef.key) throw new Error('Could not allocate a file identifier.');
  const value = { ...input, uploadedAt: input.uploadedAt || Date.now() };
  await fileRef.set(value);
  await ref.update({ updatedAt: Date.now() });
  return { ...value, id: fileRef.key } satisfies AuthorManuscriptFile;
}

export async function getAuthorManuscriptFile(userId: string, submissionId: string, fileId: string) {
  const fileSnapshot = await getFirebaseAdminDatabase()
    .ref(`users/${userId}/manuscripts/${submissionId}/files/${fileId}`).get();
  if (!fileSnapshot.exists()) return null;
  const value = record(fileSnapshot.val());
  return {
    id: fileId,
    fileName: text(value.fileName),
    fileType: text(value.fileType),
    fileSize: Number(value.fileSize) || 0,
    version: Number(value.version) || 1,
    uploadedAt: time(value.uploadedAt),
    storageProvider: 'cloudinary',
    storagePublicId: text(value.storagePublicId),
    storageResourceType: 'raw',
    storageDeliveryType: 'authenticated',
    storageFormat: text(value.storageFormat),
  } satisfies AuthorManuscriptFile;
}

export async function submitAuthorDraft(userId: string, submissionId: string) {
  const db = getFirebaseAdminDatabase();
  const ref = db.ref(`users/${userId}/manuscripts/${submissionId}`);
  const snapshot = await ref.get();
  if (!snapshot.exists()) return null;
  const current = record(snapshot.val());
  if (status(current.status) !== 'DRAFT') return null;
  const abstract = text(current.abstract).trim();
  const requirements = Array.isArray(current.requirements) ? current.requirements.map(Boolean) : [];
  if (!text(current.title).trim() || !abstract || Object.keys(record(current.files)).length === 0) {
    throw new Error('A title, abstract, and manuscript file are required to submit.');
  }
  if (abstract.split(/\s+/).length > 250) throw new Error('Keep the abstract within 250 words before continuing.');
  if (requirements.length !== 3 || requirements.some((value) => !value)) {
    throw new Error('Confirm each submission requirement before continuing.');
  }
  const now = Date.now();
  const updated = {
    ...current,
    status: 'SUBMITTED' satisfies ManuscriptStatus,
    submittedAt: now,
    updatedAt: now,
    statusHistory: {
      ...record(current.statusHistory),
      [db.ref().push().key!]: {
        fromStatus: 'DRAFT',
        toStatus: 'SUBMITTED',
        note: 'Manuscript submitted by author.',
        changedById: userId,
        createdAt: now,
      },
    },
  };
  await ref.set(updated);
  const notificationRef = db.ref(`users/${userId}/notifications`).push();
  await notificationRef.set({
    title: 'Manuscript submitted',
    message: `${text(current.manuscriptNumber, submissionId)} was submitted successfully.`,
    href: `/dashboard/author/submissions/${submissionId}`,
    isRead: false,
    createdAt: now,
  });
  return mapManuscript(submissionId, updated, await getJournalNames());
}

export async function changeAuthorSubmissionStatus(
  userId: string,
  submissionId: string,
  expectedStatuses: ManuscriptStatus[],
  nextStatus: ManuscriptStatus,
  note: string,
) {
  const db = getFirebaseAdminDatabase();
  const itemRef = db.ref(`users/${userId}/manuscripts/${submissionId}`);
  let previousStatus: ManuscriptStatus | null = null;
  let now = Date.now();
  const result = await itemRef.transaction((current) => {
    if (!current || !expectedStatuses.includes(status(current.status))) return;
    previousStatus = status(current.status);
    now = Date.now();
    return {
      ...current,
      status: nextStatus,
      updatedAt: now,
      ...(nextStatus === 'WITHDRAWN' ? { withdrawnAt: now } : {}),
    };
  });
  if (!result.committed || !previousStatus) return null;

  const item = mapManuscript(submissionId, result.snapshot.val(), await getJournalNames());
  const historyId = db.ref(`users/${userId}/manuscripts/${submissionId}/statusHistory`).push().key;
  const notificationId = db.ref(`users/${userId}/notifications`).push().key;
  if (!historyId || !notificationId) throw new Error('Could not allocate status history identifiers.');
  const updates: Record<string, unknown> = {};
  updates[`users/${userId}/manuscripts/${submissionId}/statusHistory/${historyId}`] = {
    fromStatus: previousStatus,
    toStatus: nextStatus,
    note,
    changedById: userId,
    createdAt: now,
  };
  updates[`users/${userId}/notifications/${notificationId}`] = {
    title: 'Submission withdrawn',
    message: `${item.manuscriptNumber} has been withdrawn from the review process.`,
    href: `/dashboard/author/submissions/${submissionId}`,
    isRead: false,
    createdAt: now,
  };
  await db.ref().update(updates);
  return item;
}

export async function deleteAuthorDraft(userId: string, submissionId: string) {
  const ref = getFirebaseAdminDatabase().ref(`users/${userId}/manuscripts/${submissionId}`);
  const snapshot = await ref.get();
  if (!snapshot.exists()) return 'NOT_FOUND' as const;
  const current = record(snapshot.val());
  if (status(current.status) !== 'DRAFT') return 'FORBIDDEN' as const;
  const transaction = await ref.transaction((value) => {
    if (!value || status(record(value).status) !== 'DRAFT') return;
    return null;
  });
  if (!transaction.committed) {
    const latest = await ref.get();
    return latest.exists() ? 'FORBIDDEN' as const : 'NOT_FOUND' as const;
  }
  await Promise.all(mapFiles(current.files).map((file) => deletePrivateRawAsset(file.storagePublicId)));
  return 'DELETED' as const;
}

export async function markAuthorNotificationRead(userId: string, notificationId: string) {
  const ref = getFirebaseAdminDatabase().ref(`users/${userId}/notifications/${notificationId}`);
  const snapshot = await ref.get();
  if (!snapshot.exists()) return false;
  await ref.update({ isRead: true, readAt: Date.now() });
  return true;
}

export async function markAllAuthorNotificationsRead(userId: string) {
  const db = getFirebaseAdminDatabase();
  const snapshot = await db.ref(`users/${userId}/notifications`).get();
  const notifications = record(snapshot.val());
  const updates: Record<string, unknown> = {};
  const readAt = Date.now();
  for (const [id, raw] of Object.entries(notifications)) {
    if (!Boolean(record(raw).isRead)) {
      updates[`users/${userId}/notifications/${id}/isRead`] = true;
      updates[`users/${userId}/notifications/${id}/readAt`] = readAt;
    }
  }
  if (Object.keys(updates).length) await db.ref().update(updates);
}

export function isManuscriptStatus(value: string): value is ManuscriptStatus {
  return VALID_STATUSES.has(value);
}

export function isSortOption(value: string): value is SortOption {
  return ['updatedAt_desc', 'updatedAt_asc', 'submittedAt_desc', 'submittedAt_asc', 'title_asc', 'title_desc'].includes(value);
}

export function formatRelativeTime(timestamp: number, now = Date.now()) {
  if (!timestamp) return 'Not updated yet';
  const minutes = Math.max(0, Math.floor((now - timestamp) / 60_000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' }).format(timestamp);
}

