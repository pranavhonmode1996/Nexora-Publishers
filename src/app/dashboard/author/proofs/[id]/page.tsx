import type { Metadata } from 'next';
import { GalleyProofReview } from '@/components/galley-proof/GalleyProofReview';

export const metadata: Metadata = {
  title: 'Galley Proof Review — Scholara',
  description: 'Review the typeset manuscript proof, add annotations, and approve corrections.',
};

export default async function GalleyProofPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <GalleyProofReview proofId={id} />;
}
