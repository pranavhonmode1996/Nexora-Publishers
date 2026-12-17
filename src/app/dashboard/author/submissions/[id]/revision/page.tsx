import type { Metadata } from 'next';
import { RevisionResponse } from '@/components/revision-response/RevisionResponse';

export const metadata: Metadata = {
  title: 'Revise submission — Scholara',
  description: 'Respond to editor and reviewer comments and prepare revised manuscript files.',
};

export default async function RevisionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RevisionResponse submissionId={id} />;
}
