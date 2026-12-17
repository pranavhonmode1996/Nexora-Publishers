import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header/SiteHeader';
import { SiteFooter } from '@/components/site-footer/SiteFooter';
import { PoliciesPage } from '@/components/policies-page/PoliciesPage';
export const metadata: Metadata = { title: 'Policies & Ethics — Scholara', description: 'Review Scholara peer review, plagiarism, publication ethics, corrections, privacy, and terms policies.' };
export default function PoliciesRoute() { return <><a className="skip-link" href="#main-content">Skip to content</a><SiteHeader /><main id="main-content"><PoliciesPage /></main><SiteFooter /></>; }
