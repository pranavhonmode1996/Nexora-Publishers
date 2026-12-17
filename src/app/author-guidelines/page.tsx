import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header/SiteHeader';
import { AuthorGuidelines } from '@/components/author-guidelines/AuthorGuidelines';
export const metadata: Metadata = { title: 'Author Guidelines — Scholara', description: 'Formatting, citation, and ethical standards for manuscripts submitted to Scholara journals.' };
export default function AuthorGuidelinesPage() { return <><a className="skip-link" href="#top">Skip to content</a><SiteHeader /><main id="top"><AuthorGuidelines /></main></>; }
