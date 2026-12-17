'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ActionLink } from '@/components/button/ActionLink';
import './JournalsDirectory.scss';

type Journal = { subject: string; title: string; issn: string; articles: number; editor: string; accepting: boolean; call: boolean; tone: string; cover: string };
const journals: Journal[] = [
  { subject: 'Oncology', title: 'Journal of Cancer Research Reviews & Reports', issn: '2789-4120', articles: 1420, editor: 'Dr. Elena Rostova', accepting: true, call: true, tone: 'rose', cover: '/images/journal-cancer.jpg' },
  { subject: 'Cardiology', title: 'Cardiovascular Horizons & Trials', issn: '2789-8834', articles: 980, editor: 'Prof. Marcus Vance', accepting: true, call: false, tone: 'blue', cover: '/images/journal-cardiology.jpg' },
  { subject: 'AI & Robotics', title: 'Applied Neural Engineering', issn: '2991-1045', articles: 640, editor: 'Dr. Kenji Takahashi', accepting: true, call: true, tone: 'gold', cover: '/images/journal-neural.jpg' },
  { subject: 'Climate Science', title: 'Earth & Climate Systems', issn: '2789-5590', articles: 710, editor: 'Dr. Amara Okafor', accepting: false, call: false, tone: 'green', cover: '/images/journal-climate.jpg' },
];
const categories = [{ name: 'Clinical Medicine', count: 48, children: ['Oncology', 'Cardiology', 'Neurology'] }, { name: 'Pharma & Life Sciences', count: 34, children: ['Genomics'] }, { name: 'Engineering & Technology', count: 39, children: ['AI & Robotics'] }, { name: 'Earth & Environment', count: 21, children: ['Climate Science'] }];

export function JournalsDirectory() {
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState('');
  const [acceptingOnly, setAcceptingOnly] = useState(false);
  const [callsOnly, setCallsOnly] = useState(false);
  const [sort, setSort] = useState('A–Z');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return journals.filter(j => (!q || `${j.title} ${j.subject} ${j.editor}`.toLowerCase().includes(q)) && (!subject || j.subject === subject) && (!acceptingOnly || j.accepting) && (!callsOnly || j.call)).sort((a, b) => sort === 'Newest' ? b.issn.localeCompare(a.issn) : sort === 'Most articles' ? b.articles - a.articles : a.title.localeCompare(b.title));
  }, [query, subject, acceptingOnly, callsOnly, sort]);
  const reset = () => { setQuery(''); setSubject(''); setAcceptingOnly(false); setCallsOnly(false); };
  return <div className="directory-page">
    <div className="directory-title"><p className="eyebrow">SCHOLARLY DISCOVERY</p><h1>Our Journals</h1><p>Showing 184 peer-reviewed open-access journals</p></div>
    <div className="directory-layout">
      <aside className="directory-filters" aria-label="Journal filters">
        <label className="directory-search"><span className="visually-hidden">Search journals</span><span aria-hidden="true">⌕</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search journals…" /></label>
        <fieldset><legend>Subject categories</legend>{categories.map(category => <div className="category-group" key={category.name}><button className="category-parent" type="button" onClick={() => setSubject(subject === category.children[0] ? '' : category.children[0])}><span>{category.name}</span><small>{category.count}</small></button>{category.children.map(child => <label className="filter-choice" key={child}><input type="radio" name="subject" checked={subject === child} onChange={() => setSubject(subject === child ? '' : child)} /><span>{child}</span></label>)}</div>)}</fieldset>
        <fieldset><legend>Availability</legend><label className="filter-choice"><input type="checkbox" checked={acceptingOnly} onChange={e => setAcceptingOnly(e.target.checked)} /><span>Accepting submissions</span></label><label className="filter-choice"><input type="checkbox" checked={callsOnly} onChange={e => setCallsOnly(e.target.checked)} /><span>Has open call for papers</span></label></fieldset>
        <button className="preview-button" type="button" onClick={reset}>Reset filters</button>
      </aside>
      <section className="directory-results" aria-label="Journal results" aria-live="polite">
        <div className="directory-toolbar"><p><strong>{filtered.length ? 'Browse journals' : 'No results'}</strong><span>{filtered.length} shown</span></p><div className="directory-toolbar__controls"><label htmlFor="journal-sort">Sort by:<select id="journal-sort" value={sort} onChange={e => setSort(e.target.value)}><option>A–Z</option><option>Newest</option><option>Most articles</option></select></label><div className="directory-view-toggle" role="group" aria-label="Journal display"><button type="button" aria-label="Grid view" aria-pressed={view==='grid'} className={view==='grid'?'is-active':''} onClick={()=>setView('grid')}>▦</button><button type="button" aria-label="List view" aria-pressed={view==='list'} className={view==='list'?'is-active':''} onClick={()=>setView('list')}>☷</button></div></div></div>
        {filtered.length ? <div className={`directory-cards${view==='list'?' directory-cards--list':''}`}>{filtered.map(j => <article className="directory-card" key={j.issn}><div className="directory-card__main"><div className={`directory-card__art directory-card__art--${j.tone}`} aria-hidden="true"><img src={j.cover} alt="" /></div><div className="directory-card__body"><span className={`directory-card__subject directory-card__subject--${j.tone}`}>{j.subject}</span><h2>{j.title}</h2><p className="directory-card__issn">ISSN {j.issn} · {j.articles.toLocaleString()} articles</p><p className="directory-card__editor">EiC: {j.editor}</p></div></div><footer className="directory-card__actions"><Link href={`/journals/${j.issn}`}>View journal</Link><Link className="directory-card__submit" href="/dashboard/author#new-submission">Submit</Link></footer></article>)}</div> : <div className="directory-empty"><span aria-hidden="true">⌕</span><h2>No journals match those filters.</h2><p>Try clearing a subject filter or searching by a broader discipline.</p><button type="button" onClick={reset}>Reset filters</button></div>}
        {filtered.length > 0 && <nav className="pagination" aria-label="Journal pages"><button type="button" disabled aria-label="Previous page">‹</button><a href="#results" aria-current="page">1</a><a href="#results">2</a><a href="#results">3</a><button type="button" aria-label="Next page">›</button></nav>}
      </section>
    </div>
    <aside className="directory-contact"><div><h2>Can’t find your subject?</h2><p>Our editorial team can recommend the best-fit journal or help launch a new section.</p></div><ActionLink href="mailto:editorial@scholara.org">Contact us <span aria-hidden="true">→</span></ActionLink></aside>
  </div>;
}
