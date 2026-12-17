import type { Metadata } from 'next';
import { SubmissionTriage } from '@/components/submission-triage/SubmissionTriage';

export const metadata: Metadata = { title: 'Submission Triage — Scholara' };

export default async function SubmissionTriagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SubmissionTriage submissionId={id} />;
}
