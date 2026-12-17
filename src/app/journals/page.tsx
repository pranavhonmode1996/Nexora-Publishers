import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header/SiteHeader';
import { SiteFooter } from '@/components/site-footer/SiteFooter';
import { JournalsDirectory } from '@/components/journal-directory/JournalsDirectory';

export const metadata: Metadata = { title: 'Our Journals — Scholara', description: 'Explore peer-reviewed open-access journals across research disciplines.' };

export default function JournalsPage() {
  return <><a className="skip-link" href="#main-content">Skip to content</a><SiteHeader /><main id="main-content"><JournalsDirectory /></main><SiteFooter /></>;
}
