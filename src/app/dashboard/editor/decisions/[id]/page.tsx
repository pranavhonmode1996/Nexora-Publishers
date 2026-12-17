import type { Metadata } from 'next';
import { EditorialDecision } from '@/components/editorial-decision/EditorialDecision';
export const metadata: Metadata = { title: 'Editorial Decision — Scholara' };
export default async function EditorialDecisionPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <EditorialDecision submissionId={id} />; }
