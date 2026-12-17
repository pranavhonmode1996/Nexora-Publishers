'use client';

import { useState } from 'react';
import Link from 'next/link';
import './GalleyProofReview.scss';

type Annotation = { id: number; page: number; location: string; comment: string; resolved: boolean };

export function GalleyProofReview({ proofId }: { proofId: string }) {
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [annotations, setAnnotations] = useState<Annotation[]>([{ id: 1, page: 2, location: 'Table 1', comment: 'Update unit from mg/dL to ng/mL in row 3.', resolved: true }]);
  const [comment, setComment] = useState('');
  const [copies, setCopies] = useState('25');
  const [notice, setNotice] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const id = proofId.toUpperCase().startsWith('SCH-') ? proofId.toUpperCase() : `SCH-${proofId.toUpperCase()}`;

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.dataset.theme = next;
  };
  const addAnnotation = () => {
    const text = comment.trim();
    if (!text) return;
    setAnnotations(current => [...current, { id: Date.now(), page, location: `Page ${page}`, comment: text, resolved: false }]);
    setComment('');
    setNotice('Annotation added to this preview. It has not been sent to production.');
  };

  return <div className="proof-page">
    <header className="proof-header">
      <div className="proof-header__title"><Link href="/dashboard/author" className="proof-brand"><span aria-hidden="true">S</span><span>Scholara</span></Link><span className="proof-header__divider" aria-hidden="true"/><h1>Galley Proof Review <span>· {id}</span></h1><span className="proof-countdown">36h 14m remaining</span></div>
      <div className="proof-header__actions"><button className="proof-theme" type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}><svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d={theme === 'dark' ? 'M12 3a1 1 0 0 1 1 1v1a1 1 0 1 1-2 0V4a1 1 0 0 1 1-1Zm0 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm0 3a1 1 0 0 1-1-1v-1a1 1 0 1 1 2 0v1a1 1 0 0 1-1 1Z' : 'M9.37 5.51a7 7 0 0 0 9.12 9.12A9 9 0 1 1 9.37 5.5Z'} /></svg></button><button className="proof-extension" type="button" onClick={() => setNotice('Extension requests are not connected yet. No request was sent.')}>Request extension</button><button className="proof-corrections" type="button" onClick={() => setNotice('Correction submission is not connected yet. Your corrections were not sent.')}>Submit corrections</button><button className="proof-approve" type="button" onClick={() => setNotice('Proof approval is not connected yet. The proof has not been approved.')}>Approve proof</button></div>
    </header>

    <main className="proof-main">
      {notice && <p className="proof-notice" role="status">{notice}<button type="button" aria-label="Dismiss message" onClick={() => setNotice('')}>×</button></p>}
      <section className="proof-viewer" aria-label="Proof document preview">
        <div className="proof-viewer__toolbar"><span aria-live="polite">Page {page} of 12 · proof_792_v2.pdf</span><div className="proof-zoom-controls" role="group" aria-label="Proof zoom"><button type="button" aria-label="Zoom out" disabled={zoom <= 50} onClick={() => setZoom(value => Math.max(50, value - 10))}>−</button><span aria-live="polite">{zoom}%</span><button type="button" aria-label="Zoom in" disabled={zoom >= 150} onClick={() => setZoom(value => Math.min(150, value + 10))}>+</button></div></div>
        <div className="proof-canvas-wrap"><article className="proof-paper" style={{ '--proof-zoom': zoom / 100 } as React.CSSProperties}>
          <p className="proof-journal-label">J. Cancer Res. Rev. Rep. · Vol 14, Issue 4</p>
          {page === 1 ? <><h2>Circulating Tumor DNA Dynamics Predict Immunotherapy Response in Early-Stage NSCLC</h2><p className="proof-authors">Elena Rostova, Marcus Vance, Priya Nair</p><p>Proof copy ready for final author verification of tables, author affiliations, and DOI placement.</p><hr/><h3>Abstract</h3><p>Background: Circulating tumor DNA may help identify early response to immunotherapy. We evaluated longitudinal changes across a multi-center cohort.</p><p>Methods: Plasma samples were collected at baseline and during treatment. Molecular response was compared with radiographic outcomes.</p></> : <><h2>Article proof · page {page}</h2><p className="proof-authors">Circulating Tumor DNA Dynamics Predict Immunotherapy Response in Early-Stage NSCLC</p><p>This is a preview of the typeset article. Open the original PDF in the connected proof viewer to inspect page {page}.</p></>}
          <span className="proof-page-number">{page}</span>
        </article></div>
        <div className="proof-pagination"><button type="button" disabled={page === 1} onClick={() => setPage(value => Math.max(1, value - 1))}>← Previous page</button><span>Page {page} / 12</span><button type="button" disabled={page === 12} onClick={() => setPage(value => Math.min(12, value + 1))}>Next page →</button></div>
      </section>

      <aside className="proof-sidebar" aria-label="Proof comments and reprints">
        <section className="proof-panel" aria-labelledby="annotations-title"><h2 id="annotations-title">Proof annotations <span>({annotations.length + 1})</span></h2><div className="proof-annotation proof-annotation--resolved"><div><span>Page 2 · Table 1</span><strong>Resolved</strong></div><p>Update unit from mg/dL to ng/mL in row 3.</p></div>{annotations.filter(item => !item.resolved).map(item => <div className="proof-annotation" key={item.id}><div><span>{item.location}</span><strong>Open</strong></div><p>{item.comment}</p></div>)}<label className="visually-hidden" htmlFor="proof-comment">Add annotation with page number</label><textarea id="proof-comment" rows={3} value={comment} onChange={event => setComment(event.target.value)} placeholder={`Add annotation for page ${page}...`} /><button className="proof-add-comment" type="button" disabled={!comment.trim()} onClick={addAnnotation}>Add comment</button></section>
        <section className="proof-panel proof-reprints" aria-labelledby="reprints-title"><h2 id="reprints-title">Order printed reprints</h2><label htmlFor="reprint-count">Copies<select id="reprint-count" value={copies} onChange={event => setCopies(event.target.value)}><option value="25">25 copies ($120)</option><option value="50">50 copies ($210)</option></select></label><button type="button" onClick={() => setNotice(`${copies} reprints added to your draft order. Checkout is not connected.`)}>Add reprints to order</button></section>
      </aside>
    </main>
  </div>;
}
