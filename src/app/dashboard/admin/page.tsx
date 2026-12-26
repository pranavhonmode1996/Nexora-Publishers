import type { Metadata } from 'next';
import { AdminWorkspace } from '@/components/admin-workspace/AdminWorkspace';
import { requireRole } from '@/lib/firebase/session';
export const metadata: Metadata = { title: 'Admin Dashboard — Scholara' };
export default async function AdminHomePage() {
  await requireRole('ADMIN');
  return <AdminWorkspace screen="overview" />;
}
