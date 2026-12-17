import type { Metadata } from 'next';
import { AuthorDashboard } from '@/components/author-dashboard/AuthorDashboard';
export const metadata: Metadata = { title: 'Author Dashboard — Scholara', description: 'Track manuscripts, review author tasks, and manage your membership.' };
export default function AuthorDashboardPage() { return <AuthorDashboard />; }
