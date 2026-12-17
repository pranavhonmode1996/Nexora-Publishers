import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header/SiteHeader';
import { SiteFooter } from '@/components/site-footer/SiteFooter';
import { ContactPage } from '@/components/contact-page/ContactPage';
export const metadata: Metadata = { title: 'Contact Scholara', description: 'Reach Scholara editorial, membership, billing, and technical support teams.' };
export default function ContactRoute() { return <><a className="skip-link" href="#main-content">Skip to content</a><SiteHeader /><main id="main-content"><ContactPage /></main><SiteFooter /></>; }
