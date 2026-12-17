import type { Metadata } from 'next';
import { SubmissionWizard } from '@/components/submission-wizard/SubmissionWizard';

export const metadata: Metadata = {
  title: 'New Submission — Scholara',
  description: 'Prepare a manuscript submission for peer review in the Scholara author portal.',
};

export default function NewSubmissionPage() {
  return <SubmissionWizard />;
}
