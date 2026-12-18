import type { Metadata } from 'next';
import { EmailVerification } from '@/components/email-verification/EmailVerification';

export const metadata: Metadata = { title: 'Check your email — Scholara' };
export default function VerifyEmailSentPage() { return <EmailVerification sent />; }
