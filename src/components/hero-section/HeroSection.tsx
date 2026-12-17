import Link from 'next/link';
import './HeroSection.scss';

const popularTopics = ['Oncology', 'AI & Robotics', 'Climate Systems', 'Pharmacology'];

export function HeroSection() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <img className="hero__background" src="/images/research-library.jpg" alt="" aria-hidden="true" />
      <div className="hero__scrim" aria-hidden="true" />

      <div className="hero__inner">
        <div className="hero__copy">
          <p className="hero__kicker">
            <span className="material-symbols-outlined" aria-hidden="true">public</span>
            <span>2026 Open Access Index · 142 Countries</span>
          </p>

          <h1 id="hero-title">Publish your research. Reach the world.</h1>
          <p className="hero__intro">
            Fast, transparent peer review across 180+ open-access journals. Every accepted paper receives a permanent DOI, CC-BY licensing, and global indexing.
          </p>

          <form className="hero-search" action="/journals" role="search" aria-label="Search scholarly content">
            <label className="visually-hidden" htmlFor="hero-search-scope">Search scope</label>
            <select id="hero-search-scope" name="scope" defaultValue="journals">
              <option value="journals">Journals</option>
              <option value="articles">Articles</option>
              <option value="authors">Authors</option>
            </select>
            <div className="hero-search__input-wrap">
              <span className="material-symbols-outlined" aria-hidden="true">search</span>
              <label className="visually-hidden" htmlFor="hero-search-query">Search journals, articles, or authors</label>
              <input id="hero-search-query" type="search" name="q" placeholder="Search oncology, CRISPR, ISSN, or author name..." />
            </div>
            <button type="submit">Search</button>
          </form>

          <nav className="hero__topics" aria-label="Popular research topics">
            <span className="hero__topics-label">Popular:</span>
            {popularTopics.map((topic) => (
              <Link key={topic} href={`/journals?q=${encodeURIComponent(topic)}`}>
                {topic}
              </Link>
            ))}
          </nav>

          <div className="hero__actions">
            <Link className="action-link action-link--primary" href="/dashboard/author/new-submission">
              <span className="material-symbols-outlined" aria-hidden="true">upload_file</span>
              <span>Submit Manuscript</span>
            </Link>
            <Link className="action-link action-link--outline" href="/journals">Explore Journals</Link>
          </div>
        </div>

        <div className="hero__cards" aria-label="Publishing highlights">
          <article className="hero-card">
            <span className="hero-card__badge">Published Today</span>
            <h2>Liquid Biopsy Panels in Stage I Lung Adenocarcinoma</h2>
            <p>Dr. Elena Rostova · 1,840 views</p>
          </article>

          <article className="hero-card hero-card--offset">
            <p className="hero-card__status">
              <span className="material-symbols-outlined" aria-hidden="true">verified</span>
              Peer Review Complete
            </p>
            <h2>18-day median first decision</h2>
            <p>Double-checked plagiarism &amp; DOI</p>
          </article>

          <article className="hero-card hero-card--featured">
            <img src="/images/journal-cancer.jpg" alt="" aria-hidden="true" />
            <div>
              <p className="hero-card__journal-label">Featured Issue · Vol 14</p>
              <h2>Journal of Cancer Research Reviews</h2>
              <p className="hero-card__issn">ISSN 2789-4120 · CC-BY 4.0</p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
