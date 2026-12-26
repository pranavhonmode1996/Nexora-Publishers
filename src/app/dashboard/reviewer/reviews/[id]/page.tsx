import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ReviewForm } from '@/components/review-form/ReviewForm';
import { getAssignedReview } from '@/lib/data/reviewer';
import { requireRole } from '@/lib/firebase/session';

export const metadata: Metadata = {
  title: 'Review Form — Scholara',
  description: 'Complete a structured peer review and submit confidential feedback to the editor.',
};

export default async function ReviewFormPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireRole('REVIEWER');
  const { id } = await params;
  const review = await getAssignedReview(session.uid, id);
  if (!review) notFound();
  return <ReviewForm review={review} />;
}
