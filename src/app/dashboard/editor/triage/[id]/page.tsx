import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SubmissionTriage } from '@/components/submission-triage/SubmissionTriage';
import { getEditorialSubmission, getEligibleReviewers } from '@/lib/data/editor';
import { requireRole } from '@/lib/firebase/session';

export const metadata: Metadata = { title: 'Submission Triage — Scholara' };

export default async function SubmissionTriagePage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole('EDITOR');
  const { id } = await params;
  const [submission, reviewers] = await Promise.all([getEditorialSubmission(id), getEligibleReviewers()]);
  if (!submission) notFound();
  const initialDeadline = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return <SubmissionTriage submission={submission} reviewers={reviewers} initialDeadline={initialDeadline} />;
}
