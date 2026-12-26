import type { Metadata } from 'next';
import { AdminWorkspace, type AdminScreenKey } from '@/components/admin-workspace/AdminWorkspace';
import { listAdminInvoices } from '@/lib/data/admin-billing';
import { listAdminUsers } from '@/lib/data/admin-users';
import { requireRole } from '@/lib/firebase/session';

const validScreens: AdminScreenKey[] = ['issues', 'production', 'journals', 'memberships', 'users', 'finance', 'settings', 'account'];
export const metadata: Metadata = { title: 'Publisher Administration — Scholara' };
export default async function AdminScreenPage({ params }: { params: Promise<{ screen: string }> }) {
  const session = await requireRole('ADMIN');
  const { screen } = await params;
  const current = validScreens.includes(screen as AdminScreenKey) ? screen as AdminScreenKey : 'account';
  const [usersPage, invoices] = await Promise.all([
    current === 'users' ? listAdminUsers() : Promise.resolve(null),
    current === 'finance' ? listAdminInvoices() : Promise.resolve([]),
  ]);
  return <AdminWorkspace screen={current} initialUsers={usersPage?.users} initialPageToken={usersPage?.nextPageToken} currentAdminId={session.uid} initialInvoices={invoices} />;
}
