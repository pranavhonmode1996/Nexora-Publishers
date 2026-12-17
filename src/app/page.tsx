import { SiteHeader } from '@/components/site-header/SiteHeader';
import { SiteFooter } from '@/components/site-footer/SiteFooter';
import { HeroSection } from '@/components/hero-section/HeroSection';
import { StatsStrip } from '@/components/stats-strip/StatsStrip';
import { SubjectGrid } from '@/components/subject-grid/SubjectGrid';
import { JournalList } from '@/components/journal-list/JournalList';
import { ArticleList } from '@/components/article-list/ArticleList';
import { ProcessSteps } from '@/components/process-steps/ProcessSteps';
import { MembershipCards } from '@/components/membership-cards/MembershipCards';
import { SectionHeading } from '@/components/section-heading/SectionHeading';
import './home.scss';

export default function HomePage() {
  return <><a className="skip-link" href="#main-content">Skip to content</a><SiteHeader /><main id="main-content">
    <HeroSection />
    <StatsStrip />
    <section className="home-section" id="subjects"><SectionHeading eyebrow="DISCOVER" title="Browse by subject" action="See all subjects" /><SubjectGrid /></section>
    <section className="home-section home-section--tinted" id="journals"><SectionHeading eyebrow="THE SCHOLARA INDEX" title="Trending journals" action="Explore all journals" /><JournalList /></section>
    <section className="home-section" id="articles"><SectionHeading eyebrow="LATEST RESEARCH" title="New articles" action="Browse all articles" /><ArticleList /></section>
    <section className="home-section home-section--tinted" id="process"><SectionHeading eyebrow="SIMPLE BY DESIGN" title="From manuscript to published DOI in 5 steps" action="View full process" /><ProcessSteps /></section>
    <section className="home-section" id="membership"><SectionHeading eyebrow="MEMBERSHIP" title="Publish more, worry less" description="Support your research with predictable publishing costs and dedicated author services." /><MembershipCards /></section>
    <section className="home-section home-section--testimonials"><SectionHeading eyebrow="OUR COMMUNITY" title="Trusted by researchers worldwide" /><div className="testimonial-grid"><blockquote>“From submission to live DOI took 21 days. The reviewer comments were constructive and the galley proof tool was effortless.”<cite>Dr. Elena Rostova · Karolinska Institute</cite></blockquote><blockquote>“Our lab’s Institutional Membership paid for itself by our second paper. Zero APC surprises.”<cite>Prof. Marcus Vance · ETH Zurich</cite></blockquote><blockquote>“Tracking every stage of peer review in real time gave our team total clarity ahead of grant deadlines.”<cite>Dr. Kenji Takahashi · University of Tokyo</cite></blockquote></div></section>
    <section className="home-cta"><div><p className="eyebrow">YOUR NEXT DISCOVERY STARTS HERE</p><h2>Ready to share your next breakthrough?</h2><p>Submit your manuscript in minutes and track peer review from one unified dashboard.</p></div><a href="#submit" className="cta-link">Start submission <span aria-hidden="true">→</span></a></section>
  </main><SiteFooter /></>;
}
