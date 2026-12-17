import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header/SiteHeader';
import { SiteFooter } from '@/components/site-footer/SiteFooter';
import { MembershipDirectory } from '@/components/membership-directory/MembershipDirectory';
export const metadata: Metadata = { title: 'Membership Holders Directory — Scholara', description: 'Browse verified active and historical Scholara membership holders worldwide.' };
export default function MembershipDirectoryPage() { return <><a className="skip-link" href="#main-content">Skip to content</a><SiteHeader /><main id="main-content"><MembershipDirectory /></main><SiteFooter /></>; }
