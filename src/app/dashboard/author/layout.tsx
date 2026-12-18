import type { ReactNode } from 'react';
import { requireRole } from '@/lib/firebase/session';

export default async function AuthorDashboardLayout({ children }: { children: ReactNode }) {
  await requireRole('AUTHOR');
  return children;
}
