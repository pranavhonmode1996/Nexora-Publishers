import type { Metadata } from 'next';
import { AdminWorkspace } from '@/components/admin-workspace/AdminWorkspace';
export const metadata: Metadata = { title: 'Admin Dashboard — Scholara' };
export default function AdminHomePage() { return <AdminWorkspace screen="overview" />; }
