import type { Metadata } from 'next';
import { EmailVerification } from '@/components/email-verification/EmailVerification';

export const metadata: Metadata = { title: 'Verify your email — Scholara' };
export default function VerifyEmailPage() { return <EmailVerification />; }
