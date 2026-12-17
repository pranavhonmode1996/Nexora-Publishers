import type { Metadata } from 'next';
import { MembershipCheckout } from '@/components/membership-checkout/MembershipCheckout';

export const metadata: Metadata = {
  title: 'Membership Checkout — Scholara',
  description: 'Choose a Scholara membership plan and enter your billing details.',
};

export default async function MembershipCheckoutPage({ searchParams }: { searchParams: Promise<{ plan?: string; years?: string }> }) {
  const params = await searchParams;
  const initialPlan = params.plan === 'Institutional' ? 'Institutional' : 'Individual';
  const parsedYears = Number(params.years);
  const initialYears = parsedYears === 1 || parsedYears === 3 ? parsedYears : 2;
  return <MembershipCheckout initialPlan={initialPlan} initialYears={initialYears} />;
}
