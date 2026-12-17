import Link from 'next/link';
import './AuthorGuidelines.scss';

const contents = [
  ['open-access', 'Open Access Policy'], ['declaration', 'Manuscript Declaration'],
  ['preparation', 'Preparation'], ['title-page', 'Title Page'], ['abstract', 'Abstract'],
  ['references', 'References'], ['tables', 'Tables'], ['figures', 'Figures'],
  ['fees', 'Fees'], ['proofs', 'Galley Proofs'], ['reprints', 'Reprints'], ['ethics', 'Ethics'],
];

const paths = {
  description: 'M6 3h9l4 4v14H6z M15 3v5h4 M9 12h7 M9 16h7',
  lightbulb: 'M9 18h6 M10 22h4 M8.2 14.5A7 7 0 1 1 15.8 14.5C15 15.2 15 16 15 17H9c0-1 0-1.8-.8-2.5Z M12 2v1 M4.9 4.9l.7.7 M19.1 4.9l-.7.7',
  warning: 'M12 9v4 M12 17h.01 M10.3 3.9 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z',
  up: 'M12 19V5 M6 11l6-6 6 6',
};

function Icon({ name }: { name: keyof typeof paths }) {
  return <svg className={`guidelines-icon guidelines-icon--${name}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={paths[name]} /></svg>;
}

export function AuthorGuidelines() {
  return <div className="guidelines-layout">
    <aside className="guidelines-sidebar">
      <h2>Contents</h2>
      <nav aria-label="Guidelines sections">{contents.map(([id, title], index) => <a className={index === 0 ? 'is-active' : ''} key={id} href={`#${id}`} aria-current={index === 0 ? 'location' : undefined}>{title}</a>)}</nav>
    </aside>

    <div className="guidelines-main-column">
      <header className="guidelines-heading">
        <div><h1>Author Guidelines</h1><p>Formatting, citation, and ethical standards for all Scholara journals.</p></div>
        <section className="guidelines-template-card" aria-label="Manuscript template download">
          <Icon name="description" />
          <div><h2>Manuscript Template (.docx)</h2><a href="/manuscript-template.docx" download>Download Template</a></div>
        </section>
      </header>

      <article className="guidelines-content">
        <section id="open-access" className="guidelines-card">
          <h2>1. Open Access Policy</h2>
          <p>All articles published by Scholara are immediately available worldwide under a Creative Commons Attribution 4.0 (CC-BY 4.0) license, allowing unrestricted reuse with proper attribution.</p>
          <aside className="guideline-tip"><Icon name="lightbulb" /><p><strong>Tip:</strong> Active Scholara Members receive automatic 100% APC waivers when submitting as corresponding author.</p></aside>
        </section>

        <section id="references" className="guidelines-card">
          <h2>6. References &amp; Citation Format</h2>
          <p>Number references consecutively in the order they first appear in the text using Vancouver style.</p>
          <pre><code>[1] Rostova E, Vance M, Nair P. Circulating Tumor DNA Dynamics in Early NSCLC. J Cancer Res Rev Rep. 2026;14(4):112-124. doi:10.5555/scholara.2026.0841</code></pre>
        </section>

        <section id="figures" className="guidelines-card">
          <h2>8. Figure Resolution Requirements</h2>
          <div className="guidelines-table-wrap"><table><thead><tr><th scope="col">Figure Type</th><th scope="col">Minimum DPI</th><th scope="col">Accepted Formats</th></tr></thead><tbody>
            <tr><td>Microscopy / Clinical Photos</td><td>300 DPI</td><td>TIFF, PNG, JPEG</td></tr>
            <tr><td>Charts &amp; Vector Diagrams</td><td>600 DPI</td><td>SVG, EPS, PDF</td></tr>
            <tr><td>Combined Halftone + Text</td><td>450 DPI</td><td>TIFF, PNG</td></tr>
          </tbody></table></div>
          <aside className="guideline-warning"><Icon name="warning" /><p><strong>Warning:</strong> Manuscripts containing images below 300 DPI or uncropped patient identifiers will be returned prior to peer review.</p></aside>
        </section>
      </article>

      <footer className="guidelines-actions"><a href="#top"><Icon name="up" /><span>Back to top</span></a><Link href="/dashboard/author/new-submission">Start Your Submission</Link></footer>
    </div>
  </div>;
}
