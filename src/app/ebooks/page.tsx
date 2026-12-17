import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header/SiteHeader';
import { SiteFooter } from '@/components/site-footer/SiteFooter';
import { EbooksCatalog } from '@/components/ebooks-catalog/EbooksCatalog';
export const metadata: Metadata = { title: 'e-Books Catalog — Scholara', description: 'Browse open-access and paid scholarly monographs published by Scholara.' };
export default function EbooksPage() { return <><a className="skip-link" href="#main-content">Skip to content</a><SiteHeader /><main id="main-content"><EbooksCatalog /></main><SiteFooter /></>; }
