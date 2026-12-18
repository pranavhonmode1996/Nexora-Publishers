import type { Metadata } from 'next';
import { PasswordRecoveryPage } from '@/components/password-recovery/PasswordRecoveryPage';

export const metadata: Metadata = {
  title: 'Reset password — Scholara',
  description: 'Choose a new password for your Scholara account.',
};

export default function ResetPasswordRoute() {
  return <PasswordRecoveryPage />;
}
