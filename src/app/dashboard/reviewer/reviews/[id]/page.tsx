import type { Metadata } from 'next';
import { ReviewForm } from '@/components/review-form/ReviewForm';

export const metadata: Metadata = {
  title: 'Review Form — Scholara',
  description: 'Complete a structured peer review and submit confidential feedback to the editor.',
};

export default async function ReviewFormPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ReviewForm reviewId={id} />;
}
