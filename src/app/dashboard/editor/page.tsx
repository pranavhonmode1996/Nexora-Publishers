import type { Metadata } from 'next';
import { EditorDashboard } from '@/components/editor-dashboard/EditorDashboard';
import { getEditorialSubmissions } from '@/lib/data/editor';
import { formatRelativeTime } from '@/lib/data/author';
import { requireRole } from '@/lib/firebase/session';

export const metadata: Metadata = {
  title: 'Editorial Pipeline — Scholara',
  description: 'Monitor submissions across editorial stages and follow items needing attention.',
};

export default async function EditorDashboardPage() {
  await requireRole('EDITOR');
  const submissions = await getEditorialSubmissions();
  return <EditorDashboard items={submissions.map((item) => ({
    id: item.id,
    manuscriptNumber: item.manuscriptNumber,
    title: item.title,
    author: item.authorName,
    age: formatRelativeTime(item.updatedAt),
    journal: item.journalName,
    status: item.status as 'SUBMITTED' | 'UNDER_REVIEW' | 'REVISION_REQUESTED' | 'ACCEPTED' | 'REJECTED' | 'PUBLISHED' | 'WITHDRAWN',
    reviewReportCount: item.reviewReportCount,
    updatedAt: item.updatedAt,
  }))} />;
}
