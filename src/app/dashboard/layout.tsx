import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { getVerifiedSession } from '@/lib/firebase/session';

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await getVerifiedSession();
  if (!session) redirect('/login');
  return children;
}
