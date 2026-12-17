import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header/SiteHeader';
import { SiteFooter } from '@/components/site-footer/SiteFooter';
import { ArticlePage } from '@/components/article-page/ArticlePage';
export const metadata: Metadata = { title: 'Circulating Tumor DNA Dynamics — Scholara', description: 'Research article on circulating tumor DNA and immunotherapy response in early-stage non-small cell lung cancer.' };
export default async function ArticleRoute({ params }: { params: Promise<{ doi: string }> }) {
  const { doi } = await params;
  return <><a className="skip-link" href="#main-content">Skip to content</a><SiteHeader /><main id="main-content"><ArticlePage doi={decodeURIComponent(doi)} /></main><SiteFooter /></>;
}
