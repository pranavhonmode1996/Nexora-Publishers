import type { Metadata } from 'next';
import { MyMembership } from '@/components/my-membership/MyMembership';

export const metadata: Metadata = {
  title: 'My Membership — Scholara',
  description: 'View your digital member ID, plan usage, validity, and public directory settings.',
};

export default function MyMembershipPage() {
  return <MyMembership />;
}
