import type { Metadata } from 'next';
import { SubmissionDetail } from '@/components/submission-detail/SubmissionDetail';

export const metadata: Metadata = {
  title: 'Submission details — Scholara',
  description: 'Track peer review progress, files, participants, and key dates for your manuscript.',
};

export default async function SubmissionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SubmissionDetail submissionId={id} />;
}
