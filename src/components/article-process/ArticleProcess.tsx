import { ActionLink } from '@/components/button/ActionLink';
import './ArticleProcess.scss';

const processStages = [
  { title: '1. Submission', time: '~10 mins', tone: 'teal', detail: 'Author uploads manuscript files, enters ORCID metadata, and applies any Member ID for automatic fee waiver.' },
  { title: '2. Plagiarism Check', time: '24 hours', tone: 'neutral', detail: 'Automated iThenticate similarity screening verifies originality prior to editorial assignment.' },
  { title: '3. Editorial Screening', time: '2–3 days', tone: 'neutral', detail: 'Section Editor evaluates scope alignment, ethics declarations, and readiness for peer review.' },
  { title: '4. Peer Review', time: '10–14 days', tone: 'blue', detail: 'Two independent domain reviewers score originality, methodology, clarity, and significance.' },
  { title: '5. Decision · 6. Revision · 7. Acceptance & Payment · 8. Production', time: '5–7 days', tone: 'neutral', detail: 'Authors respond to comments, approve 48-hour galley proofs, and publish immediately with a Crossref DOI.' },
];

function WorkflowDiagram() {
  return <div className="process-flowchart-scroll"><img className="process-flowchart" src="/images/process-flowchart.jpg" alt="Eight-stage publishing workflow: manuscript submission, initial screening, peer review, revision and resubmission, editorial decision and acceptance, copyediting and proofing, production and layout, and open-access DOI publication." /></div>;
}

function ReviewStandards() {
  return <section className="process-review-standards" aria-labelledby="review-standards-title">
    <h2 id="review-standards-title">What reviewers look for</h2>
    <ul>{['Clear, reproducible methodology and sample sizing', 'Novel contribution to the field', 'Transparent data & ethical approval', 'High-resolution figures (300+ DPI)'].map(item => <li key={item}><span aria-hidden="true">•</span>{item}</li>)}</ul>
  </section>;
}

export function ArticleProcess() {
  return <div className="article-process-page">
    <section className="process-overview" aria-labelledby="process-title">
      <div className="process-hero-copy"><h1 id="process-title">Transparent 8-stage publishing</h1><p>Every manuscript follows a clear, trackable path from initial check to permanent Crossref DOI.</p></div>
      <dl className="process-highlights" aria-label="Publishing timeline estimates">
        <div><dt>Plagiarism Check</dt><dd>24 hours</dd></div>
        <div><dt>First Decision</dt><dd>14–18 days</dd></div>
        <div><dt>Galley Proofs</dt><dd>48 hours</dd></div>
        <div><dt>Total Median Time</dt><dd className="process-highlight-total">24 days</dd></div>
      </dl>
      <div className="process-flowchart-card"><WorkflowDiagram /></div>
    </section>

    <section className="process-details" aria-label="Publishing stages and review information">
      <div className="process-stage-list">{processStages.map((stage, index) => <details className="process-stage" key={stage.title} open={index === 0}>
        <summary><span>{stage.title}</span><span className={`process-stage-time process-stage-time--${stage.tone}`}>{stage.time}</span></summary>
        <p>{stage.detail}</p>
      </details>)}</div>
      <aside className="process-sidebar">
        <ReviewStandards />
        <section className="process-review-model" aria-labelledby="review-model-title"><h2 id="review-model-title">Single-blind review explained</h2><p>Reviewer identities remain confidential to ensure candid, rigorous critique, while authors’ institutional context is visible to editors.</p></section>
        <ActionLink href="/dashboard/author/new-submission">Submit Manuscript</ActionLink>
      </aside>
    </section>

  </div>;
}
