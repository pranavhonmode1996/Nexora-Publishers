import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header/SiteHeader';
import { ArticleProcess } from '@/components/article-process/ArticleProcess';
export const metadata: Metadata = { title: 'Article Publishing Process — Scholara', description: 'A clear, trackable eight-stage path from manuscript submission to a permanent Crossref DOI.' };
export default function ArticleProcessPage() { return <><a className="skip-link" href="#main-content">Skip to content</a><SiteHeader /><main id="main-content"><ArticleProcess /></main></>; }
