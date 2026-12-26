import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SubmissionDetail } from '@/components/submission-detail/SubmissionDetail';
import { getAuthorProfile, getAuthorSubmission } from '@/lib/data/author';
import { requireRole } from '@/lib/firebase/session';

export const metadata: Metadata = {
  title: 'Submission details — Scholara',
  description: 'Track peer review progress, files, participants, and key dates for your manuscript.',
};

export default async function SubmissionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireRole('AUTHOR');
  const [submission, profile] = await Promise.all([
    getAuthorSubmission(session.uid, id),
    getAuthorProfile(session.uid),
  ]);
  if (!submission) notFound();
  return <SubmissionDetail submission={submission} userName={profile.name || session.name || session.email || 'Author'} userAvatar={profile.avatarUrl || session.picture || ''} />;
}
