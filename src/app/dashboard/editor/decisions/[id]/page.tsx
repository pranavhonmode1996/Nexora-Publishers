import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { EditorialDecision } from '@/components/editorial-decision/EditorialDecision';
import { getEditorialDecisionData } from '@/lib/data/editor';
import { requireRole } from '@/lib/firebase/session';
export const metadata: Metadata = { title: 'Editorial Decision — Scholara' };
export default async function EditorialDecisionPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole('EDITOR');
  const { id } = await params;
  const data = await getEditorialDecisionData(id);
  if (!data) notFound();
  return <EditorialDecision data={data} />;
}
