import type { Metadata } from 'next';
import { ReviewerDashboard } from '@/components/reviewer-dashboard/ReviewerDashboard';
import { getReviewerInvitations } from '@/lib/data/editor';
import { requireRole } from '@/lib/firebase/session';

export const metadata: Metadata = {
  title: 'Reviewer Dashboard — Scholara',
  description: 'Manage peer review invitations, active reviews, and reviewer recognition.',
};

export default async function ReviewerDashboardPage() {
  const session = await requireRole('REVIEWER');
  const invitations = await getReviewerInvitations(session.uid);
  return <ReviewerDashboard invitations={invitations} />;
}
