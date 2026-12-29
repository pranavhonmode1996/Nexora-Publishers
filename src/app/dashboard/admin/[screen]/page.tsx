import type { Metadata } from 'next';
import { AdminWorkspace, type AdminScreenKey } from '@/components/admin-workspace/AdminWorkspace';
import { listAdminInvoices } from '@/lib/data/admin-billing';
import { listAdminIssues } from '@/lib/data/admin-issues';
import { listAdminMembershipApplications } from '@/lib/data/admin-memberships';
import { listAdminProductionItems } from '@/lib/data/admin-production';
import { listAdminUsers } from '@/lib/data/admin-users';
import { requireRole } from '@/lib/firebase/session';

const validScreens: AdminScreenKey[] = ['issues', 'production', 'journals', 'memberships', 'users', 'finance', 'settings', 'account'];
export const metadata: Metadata = { title: 'Publisher Administration — Scholara' };
export default async function AdminScreenPage({ params }: { params: Promise<{ screen: string }> }) {
  const session = await requireRole('ADMIN');
  const { screen } = await params;
  const current = validScreens.includes(screen as AdminScreenKey) ? screen as AdminScreenKey : 'account';
  const [usersPage, invoices, memberships, production, issuesData] = await Promise.all([
    current === 'users' ? listAdminUsers() : Promise.resolve(null),
    current === 'finance' ? listAdminInvoices() : Promise.resolve([]),
    current === 'memberships' ? listAdminMembershipApplications() : Promise.resolve([]),
    current === 'production' ? listAdminProductionItems() : Promise.resolve([]),
    current === 'issues' ? listAdminIssues() : Promise.resolve({ issues: [], candidates: [] }),
  ]);
  return <AdminWorkspace screen={current} initialUsers={usersPage?.users} initialPageToken={usersPage?.nextPageToken} currentAdminId={session.uid} initialInvoices={invoices} initialMemberships={memberships} initialProduction={production} initialIssues={issuesData.issues} initialIssueCandidates={issuesData.candidates} />;
}
