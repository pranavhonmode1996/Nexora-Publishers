import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { MembershipCheckout } from '@/components/membership-checkout/MembershipCheckout';
import { getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import { getVerifiedSession } from '@/lib/firebase/session';

export const metadata: Metadata = {
  title: 'Membership Checkout — Scholara',
  description: 'Choose a Scholara membership plan and enter your billing details.',
};

export default async function MembershipCheckoutPage({ searchParams }: { searchParams: Promise<{ plan?: string; years?: string }> }) {
  const params = await searchParams;
  const session = await getVerifiedSession();
  if (!session) redirect('/login?callbackUrl=%2Fmembership%2Fcheckout');

  const initialPlan = params.plan === 'Institutional' ? 'Institutional' : 'Individual';
  const parsedYears = Number(params.years);
  const initialYears = parsedYears === 1 || parsedYears === 3 ? parsedYears : 2;
  const userDocument = await getFirebaseAdminFirestore().collection('users').doc(session.uid).get();
  const profile = userDocument.data()?.profile;
  const initialProfile = {
    name: typeof profile?.name === 'string' ? profile.name : typeof session.name === 'string' ? session.name : '',
    affiliation: typeof profile?.affiliation === 'string' ? profile.affiliation : '',
    country: typeof profile?.country === 'string' ? profile.country : 'United States',
    journal: typeof profile?.selectedJournal === 'string' ? profile.selectedJournal : 'J. Cancer Research Reviews',
  };
  return <MembershipCheckout initialPlan={initialPlan} initialYears={initialYears} initialProfile={initialProfile} />;
}
