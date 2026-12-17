import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header/SiteHeader';
import { SiteFooter } from '@/components/site-footer/SiteFooter';
import { MembershipPricing } from '@/components/membership-pricing/MembershipPricing';
export const metadata: Metadata = { title: 'Membership & Pricing — Scholara', description: 'Predictable open-access publishing plans for individual authors and research institutions.' };
export default function MembershipPage() { return <><a className="skip-link" href="#main-content">Skip to content</a><SiteHeader /><main id="main-content"><MembershipPricing /></main><SiteFooter /></>; }
