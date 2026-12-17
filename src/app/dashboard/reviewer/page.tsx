import type { Metadata } from 'next';
import { ReviewerDashboard } from '@/components/reviewer-dashboard/ReviewerDashboard';

export const metadata: Metadata = {
  title: 'Reviewer Dashboard — Scholara',
  description: 'Manage peer review invitations, active reviews, and reviewer recognition.',
};

export default function ReviewerDashboardPage() {
  return <ReviewerDashboard />;
}
