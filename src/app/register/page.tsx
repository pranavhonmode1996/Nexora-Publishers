import type { Metadata } from 'next';
import { RegisterPage } from '@/components/register-page/RegisterPage';

export const metadata: Metadata = {
  title: 'Create your account — Scholara',
  description: 'Create a Scholara account to submit manuscripts, review papers, and manage journal memberships.',
};

export default function RegisterRoute() {
  return <RegisterPage />;
}
