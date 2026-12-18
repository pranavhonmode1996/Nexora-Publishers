import type { ReactNode } from 'react';
import { requireRole } from '@/lib/firebase/session';

export default async function AdminDashboardLayout({ children }: { children: ReactNode }) {
  await requireRole('ADMIN');
  return children;
}
