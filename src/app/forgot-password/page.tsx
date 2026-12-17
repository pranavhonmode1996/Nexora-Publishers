import type { Metadata } from 'next';
import { PasswordRecoveryPage } from '@/components/password-recovery/PasswordRecoveryPage';

export const metadata: Metadata = {
  title: 'Password recovery — Scholara',
  description: 'Request a password reset, verify your email, and choose a new Scholara password.',
};

export default function ForgotPasswordRoute() {
  return <PasswordRecoveryPage />;
}
