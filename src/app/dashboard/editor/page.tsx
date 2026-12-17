import type { Metadata } from 'next';
import { EditorDashboard } from '@/components/editor-dashboard/EditorDashboard';

export const metadata: Metadata = {
  title: 'Editorial Pipeline — Scholara',
  description: 'Monitor submissions across editorial stages and follow items needing attention.',
};

export default function EditorDashboardPage() {
  return <EditorDashboard />;
}
