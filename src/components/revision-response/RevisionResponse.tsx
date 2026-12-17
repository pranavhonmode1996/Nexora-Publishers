'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import Link from 'next/link';
import { AuthorPortalShell } from '@/components/author-portal/AuthorPortalShell';
import './RevisionResponse.scss';

export function RevisionResponse({ submissionId }: { submissionId: string }) {
  const id = submissionId.toUpperCase().startsWith('SCH-') ? submissionId.toUpperCase() : `SCH-${submissionId.toUpperCase()}`;
  const [responses, setResponses] = useState(['', '']);
  const [coverLetter, setCoverLetter] = useState('');
  const [trackedChanges, setTrackedChanges] = useState(false);
  const [cleanFile, setCleanFile] = useState<File | null>(null);
  const [trackedFile, setTrackedFile] = useState<File | null>(null);
  const [notice, setNotice] = useState('');
  const cleanInputRef = useRef<HTMLInputElement>(null);
  const trackedInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(`scholara-revision-${id}`);
      if (!saved) return;
      const draft = JSON.parse(saved) as Record<string, unknown>;
      if (Array.isArray(draft.responses) && draft.responses.length === 2 && draft.responses.every(item => typeof item === 'string')) setResponses(draft.responses);
      if (typeof draft.coverLetter === 'string') setCoverLetter(draft.coverLetter);
      if (typeof draft.trackedChanges === 'boolean') setTrackedChanges(draft.trackedChanges);
    } catch {
      sessionStorage.removeItem(`scholara-revision-${id}`);
    }
  }, [id]);

  const chooseFile = (event: ChangeEvent<HTMLInputElement>, type: 'clean' | 'tracked') => {
    const file = event.target.files?.[0];
    if (file) {
      if (type === 'clean') setCleanFile(file);
      else setTrackedFile(file);
      setNotice('');
    }
    event.target.value = '';
  };
  const saveDraft = () => {
    try {
      sessionStorage.setItem(`scholara-revision-${id}`, JSON.stringify({ responses, coverLetter, trackedChanges }));
      setNotice('Revision details saved in this browser session. Reattach files when you return.');
    } catch {
      setNotice('Draft details could not be saved in this browser session.');
    }
  };
  const submitRevision = () => {
    if (responses.some(response => !response.trim())) {
      setNotice('Add a response to each reviewer comment before continuing.');
      return;
    }
    if (!cleanFile || !trackedFile || !trackedChanges) {
      setNotice('Attach both revised documents and confirm the tracked-changes file.');
      return;
    }
    if (!coverLetter.trim()) {
      setNotice('Add a cover letter for the editor before continuing.');
      return;
    }
    setNotice('Revision submission is not connected yet. Your files and responses were not sent.');
  };

  return <AuthorPortalShell active="submissions" currentPage="Revision response">
    <div className="revision-page">
      <Link className="revision-back-link" href={`/dashboard/author/submissions/${id}`}>← Back to submission {id}</Link>
      <section className="revision-decision" aria-labelledby="revision-title">
        <div><span>Editor decision · {id}</span><h1 id="revision-title">Revisions Required (Minor)</h1><p>Please address Reviewer 1 and Reviewer 2 comments and upload a tracked-changes manuscript.</p></div>
        <span className="revision-due">Due in 7 days <time dateTime="2026-12-24">(24 Dec)</time></span>
      </section>

      <div className="revision-columns">
        <section className="revision-comments" aria-labelledby="comments-title">
          <h2 id="comments-title">Reviewer &amp; Editor Comments</h2>
          <details className="revision-comment" open>
            <summary><span>Reviewer 1 — Clarify Cohort Inclusion Criteria</span><span className="revision-comment-status">Response needed</span></summary>
            <blockquote>“Please report the exact washout window between prior chemotherapy and baseline ctDNA draw in Table 1.”</blockquote>
            <label htmlFor="reviewer-one-response">Your response to Reviewer 1</label>
            <textarea id="reviewer-one-response" rows={4} value={responses[0]} onChange={event => setResponses(current => [event.target.value, current[1]])} placeholder="Explain how you addressed this comment and where the revision appears." />
          </details>
          <details className="revision-comment" open>
            <summary><span>Reviewer 2 — Figure 2 Legend &amp; Confidence Intervals</span><span className="revision-comment-status">Response needed</span></summary>
            <blockquote>“Include 95% CI bands on the Kaplan-Meier curve in Figure 2B.”</blockquote>
            <label htmlFor="reviewer-two-response">Your response to Reviewer 2</label>
            <textarea id="reviewer-two-response" rows={4} value={responses[1]} onChange={event => setResponses(current => [current[0], event.target.value])} placeholder="Explain how you addressed this comment and where the revision appears." />
          </details>
        </section>

        <div className="revision-upload-column">
          <section className="revision-files-card" aria-labelledby="revised-files-title">
            <h2 id="revised-files-title">Upload revised files</h2>
            <p className="revision-helper">Upload a clean copy and a tracked-changes copy of your revised manuscript.</p>
            <input ref={cleanInputRef} className="revision-file-input" type="file" accept=".doc,.docx,.pdf" onChange={event => chooseFile(event, 'clean')} aria-label="Choose clean revised manuscript" />
            <button className="revision-file-drop" type="button" onClick={() => cleanInputRef.current?.click()}><span aria-hidden="true">↑</span><strong>{cleanFile?.name ?? 'Clean revised manuscript'}</strong><small>{cleanFile ? `${(cleanFile.size / 1024 / 1024).toFixed(2)} MB · Select to replace` : 'Choose a DOCX or PDF file'}</small><span className="revision-file-browse">Browse files</span></button>
            <input ref={trackedInputRef} className="revision-file-input" type="file" accept=".doc,.docx,.pdf" onChange={event => chooseFile(event, 'tracked')} aria-label="Choose tracked-changes manuscript" />
            <button className="revision-file-drop" type="button" onClick={() => trackedInputRef.current?.click()}><span aria-hidden="true">↗</span><strong>{trackedFile?.name ?? 'Tracked-changes manuscript'}</strong><small>{trackedFile ? `${(trackedFile.size / 1024 / 1024).toFixed(2)} MB · Select to replace` : 'Choose a DOCX or PDF file'}</small><span className="revision-file-browse">Browse files</span></button>
            <label className="revision-tracked-consent"><input type="checkbox" checked={trackedChanges} onChange={event => setTrackedChanges(event.target.checked)} /><span>Includes tracked-changes markup file</span></label>
            <label className="revision-cover-letter" htmlFor="revision-cover-letter">Cover letter to editor</label>
            <textarea id="revision-cover-letter" rows={4} value={coverLetter} onChange={event => setCoverLetter(event.target.value)} placeholder="Dear Dr. Rostova, thank you for the constructive reviews..." />
          </section>
          {notice && <p className="revision-notice" role="status">{notice}</p>}
          <div className="revision-actions"><button type="button" className="revision-save" onClick={saveDraft}>Save draft</button><button type="button" className="revision-submit" onClick={submitRevision}>Submit revision <span aria-hidden="true">→</span></button></div>
          <p className="revision-local-note">Files are selected locally and will not be sent in this preview.</p>
        </div>
      </div>
    </div>
  </AuthorPortalShell>;
}
