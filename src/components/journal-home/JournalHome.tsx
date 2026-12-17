'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ActionLink } from '@/components/button/ActionLink';
import './JournalHome.scss';

const articles = [
  { type: 'RESEARCH ARTICLE', date: '16 Dec 2026', title: 'Circulating Tumor DNA Dynamics Predict Immunotherapy Response in Early NSCLC', authors: 'Elena Rostova, Marcus Vance, Priya Nair', doi: '10.5555/scholara.2026.0841' },
  { type: 'SYSTEMATIC REVIEW', date: '12 Dec 2026', title: 'Emerging Biomarkers for Precision Oncology: A Multi-Center Review', authors: 'Nadia Patel, James Chen', doi: '10.5555/scholara.2026.0827' },
  { type: 'CLINICAL TRIAL', date: '08 Dec 2026', title: 'Long-Term Outcomes of Targeted Therapy in Advanced Melanoma', authors: 'M. Laurent, E. Rostova', doi: '10.5555/scholara.2026.0794' },
];
const nav = [['Overview', '#overview'], ['Current Issue', '#current-issue'], ['Archives', '#archives'], ['Editorial Board', '#editorial-board'], ['Aims & Scope', '#aims'], ['Author Guidelines', '#guidelines'], ['Contact', '#contact']] as const;

export function JournalHome({ issn }: { issn: string }) {
  const [following, setFollowing] = useState(false);
  return <div className="journal-home">
    <nav className="journal-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/journals">Clinical Medicine</Link><span aria-hidden="true">/</span><span aria-current="page">Journal of Cancer Research Reviews &amp; Reports</span></nav>
    <section className="journal-hero" id="overview"><div className="journal-hero__cover" aria-hidden="true"><img src="/images/journal-cancer.jpg" alt="" /><span>JCR</span></div><div className="journal-hero__content"><div className="journal-tags"><span>ONCOLOGY</span><span>ISSN {issn}</span><span>OPEN ACCESS · CC-BY 4.0</span></div><h1>Journal of Cancer Research Reviews &amp; Reports</h1><p className="journal-hero__description">International peer-reviewed open-access journal publishing clinical oncology trials, liquid biopsy validations, immunotherapy mechanisms, and translational cancer reviews.</p><div className="journal-hero__actions"><ActionLink href="#submit">Submit manuscript <span aria-hidden="true">↗</span></ActionLink><ActionLink href="#membership" variant="outline">Become a member</ActionLink><button type="button" className={`follow-button${following ? ' is-following' : ''}`} onClick={() => setFollowing(!following)} aria-pressed={following}><span aria-hidden="true">{following ? '✓' : '＋'}</span>{following ? 'Following' : 'Follow journal'}</button></div><p className="journal-hero__doi"><span aria-hidden="true">◉</span> Crossref DOI registration for every accepted article</p></div></section>
    <nav className="journal-tabs" aria-label="Journal sections">{nav.map(([label, href], index) => <a key={label} href={href} className={index === 0 ? 'is-active' : ''} aria-current={index === 0 ? 'page' : undefined}>{label}</a>)}</nav>
    <section className="journal-metrics" aria-label="Journal facts"><div><strong>14 days</strong><span>First decision</span></div><div><strong>Single-blind</strong><span>Review model</span></div><div><strong>CC-BY 4.0</strong><span>License</span></div><div><strong>$850</strong><span>Standard APC · waived with membership</span></div></section>
    <section className="journal-call" aria-labelledby="call-title"><div><span className="journal-call__label">OPEN CALL FOR PAPERS · DEADLINE 28 FEB 2027</span><h2 id="call-title">Special Issue: Liquid Biopsy &amp; Early Detection</h2><p>Contribute original research and reviews on emerging approaches to early cancer detection.</p></div><ActionLink href="#submit">Submit paper <span aria-hidden="true">→</span></ActionLink></section>
    <div className="journal-content-grid"><section className="journal-articles" id="current-issue"><div className="journal-section-heading"><div><p className="eyebrow">VOLUME 18 · ISSUE 4</p><h2>Latest articles</h2></div><Link href="#archives">View current issue →</Link></div>{articles.map(article => <article className="journal-article" key={article.doi}><div className="journal-article__meta"><span>{article.type}</span><time>{article.date}</time></div><h3><Link href="#article">{article.title}</Link></h3><p>{article.authors}</p><div className="journal-article__links"><Link href="#article">Read full text →</Link><a href="#pdf" aria-label={`Download PDF: ${article.title}`}>↓ PDF</a><span>DOI: {article.doi}</span></div></article>)}</section>
    <aside className="journal-sidebar"><section className="editor-card" id="editorial-board"><p className="eyebrow">EDITOR-IN-CHIEF</p><div className="editor-avatar"><img src="/images/avatar-elena.jpg" alt="Dr. Elena Rostova" /></div><h2>Dr. Elena Rostova, MD, PhD</h2><p>Karolinska Institute<br />Stockholm, Sweden</p><Link href="#editorial-board">Editorial board →</Link></section><section className="policy-card" id="aims"><h2>Journal policies</h2><Link href="#peer-review">Peer review policy <span>↗</span></Link><Link href="#plagiarism">Plagiarism screening <span>↗</span></Link><Link href="#ethics">Publishing ethics &amp; retractions <span>↗</span></Link></section></aside></div>
    <div className="journal-hidden-anchors" aria-hidden="true"><span id="archives"/><span id="guidelines"/><span id="contact"/><span id="submit"/><span id="membership"/></div>
  </div>;
}
