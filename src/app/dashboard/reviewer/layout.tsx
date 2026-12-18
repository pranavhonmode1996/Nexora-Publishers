import type { ReactNode } from 'react';
import { requireRole } from '@/lib/firebase/session';

export default async function ReviewerDashboardLayout({ children }: { children: ReactNode }) {
  await requireRole('REVIEWER');
  return children;
}
