import type { Metadata } from 'next';
import { AdminWorkspace, type AdminScreenKey } from '@/components/admin-workspace/AdminWorkspace';

const validScreens: AdminScreenKey[] = ['issues', 'production', 'journals', 'memberships', 'users', 'finance', 'settings', 'account'];
export const metadata: Metadata = { title: 'Publisher Administration — Scholara' };
export default async function AdminScreenPage({ params }: { params: Promise<{ screen: string }> }) {
  const { screen } = await params;
  const current = validScreens.includes(screen as AdminScreenKey) ? screen as AdminScreenKey : 'account';
  return <AdminWorkspace screen={current} />;
}
