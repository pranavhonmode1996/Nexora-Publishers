import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header/SiteHeader';
import { SiteFooter } from '@/components/site-footer/SiteFooter';
import { JournalHome } from '@/components/journal-home/JournalHome';

export const metadata: Metadata = { title: 'Journal of Cancer Research Reviews & Reports — Scholara', description: 'Explore current issues, articles, editorial information, and submission details.' };
export default async function JournalPage({ params }: { params: Promise<{ issn: string }> }) {
  const { issn } = await params;
  return <><a className="skip-link" href="#main-content">Skip to content</a><SiteHeader /><main id="main-content"><JournalHome issn={issn} /></main><SiteFooter /></>;
}
