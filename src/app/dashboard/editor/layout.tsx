import type { ReactNode } from 'react';
import { requireRole } from '@/lib/firebase/session';

export default async function EditorDashboardLayout({ children }: { children: ReactNode }) {
  await requireRole('EDITOR');
  return children;
}
