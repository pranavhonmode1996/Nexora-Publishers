'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/auth/AuthProvider';
import './SubmissionWizard.scss';

const steps = ['Start', 'Upload files', 'Enter metadata', 'Confirmation', 'Next steps'];
const journals = ['Journal of Cancer Research Reviews & Reports', 'Cardiovascular Horizons & Trials', 'Applied Neural Engineering', 'Earth & Climate Systems'];
const articleTypes = ['Research Article', 'Systematic Review', 'Case Report', 'Editorial'];
const portalIconPaths: Record<string, string> = {
  dashboard: 'M3 3h8v8H3z M13 3h8v5h-8z M13 10h8v11h-8z M3 13h8v8H3z',
  submissions: 'M6 3h9l4 4v14H6z M15 3v5h4 M9 12h7 M9 16h7',
  upload: 'M12 16V4 M7 9l5-5 5 5 M4 16v4h16v-4',
  invoices: 'M5 3h14v18l-3-2-4 2-4-2-3 2z M8 8h8 M8 12h8 M8 16h4',
  membership: 'M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  notifications: 'M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',
  profile: 'M20 21a8 8 0 0 0-16 0 M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  help: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M9.5 9a2.5 2.5 0 1 1 4.2 1.8c-1.2 1-1.7 1.3-1.7 2.7 M12 17.5h.01',
  search: 'M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5z M10.5 14a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z',
};

function PortalIcon({ name }: { name: keyof typeof portalIconPaths }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d={portalIconPaths[name]} /></svg>;
}

export function SubmissionWizard() {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [menuOpen, setMenuOpen] = useState(false);
  const [journal, setJournal] = useState(journals[0]);
  const [articleType, setArticleType] = useState(articleTypes[0]);
  const [membershipId, setMembershipId] = useState('');
  const [language, setLanguage] = useState('English (US/UK)');
  const [requirements, setRequirements] = useState([false, false, false]);
  const [files, setFiles] = useState<File[]>([]);
  const [existingFiles, setExistingFiles] = useState<Array<{ id: string; fileName: string; fileSize: number; fileType: string }>>([]);
  const [draftId, setDraftId] = useState('');
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fileType, setFileType] = useState<Record<string, string>>({});
  const [title, setTitle] = useState('');
  const [abstract, setAbstract] = useState('');
  const [keywords, setKeywords] = useState<string[]>([]);
  const [keywordDraft, setKeywordDraft] = useState('');
  const [authors, setAuthors] = useState<string[]>([]);
  const [notice, setNotice] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const inputRef = useRef<HTMLInputElement>(null);
  const wordCount = abstract.trim() ? abstract.trim().split(/\s+/).length : 0;
  const requirementsComplete = requirements.every(Boolean);

  useEffect(() => {
    const requestedDraftId = new URLSearchParams(window.location.search).get('draft');
    if (requestedDraftId) {
      fetch(`/api/author/submissions/${encodeURIComponent(requestedDraftId)}`, { cache: 'no-store' })
        .then(async response => {
          if (!response.ok) throw new Error('Draft not found.');
          const body = await response.json() as { item: { id: string; journalName: string; articleType: string; membershipId: string; language: string; requirements: boolean[]; title: string; abstract: string; keywords: string[]; authors: string[]; files: Array<{ id: string; fileName: string; fileSize: number; fileType: string }> } };
          const draft = body.item;
          setDraftId(draft.id);
          if (journals.includes(draft.journalName)) setJournal(draft.journalName);
          if (articleTypes.includes(draft.articleType)) setArticleType(draft.articleType);
          setMembershipId(draft.membershipId || '');
          setLanguage(draft.language || 'English (US/UK)');
          setRequirements(draft.requirements.length === 3 ? draft.requirements : [false, false, false]);
          setTitle(draft.title);
          setAbstract(draft.abstract);
          setKeywords(draft.keywords);
          setAuthors(draft.authors);
          setExistingFiles(draft.files);
        })
        .catch(() => setNotice('This draft could not be loaded. It may have been deleted or may belong to another account.'));
      return;
    }
    const authorName = user?.displayName || user?.email;
    if (authorName) setAuthors([authorName]);
  }, [user?.displayName, user?.email]);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
  };
  const updateFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files ?? []);
    if (picked.length) setFiles(current => [...current, ...picked]);
    event.target.value = '';
  };
  const continueStep = () => {
    if (step === 1 && !requirementsComplete) {
      setNotice('Please confirm each submission requirement before continuing.');
      return;
    }
    if (step === 2 && files.length === 0 && existingFiles.length === 0) {
      setNotice('Add at least the manuscript file before continuing.');
      return;
    }
    if (step === 3 && (!title.trim() || !abstract.trim() || wordCount > 250)) {
      setNotice(!title.trim() ? 'Enter a manuscript title before continuing.' : !abstract.trim() ? 'Enter an abstract before continuing.' : 'Keep the abstract within 250 words before continuing.');
      return;
    }
    setNotice('');
    setStep(current => Math.min(5, current + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const addKeyword = () => {
    const keyword = keywordDraft.trim();
    if (keyword && !keywords.some(item => item.toLowerCase() === keyword.toLowerCase())) setKeywords(current => [...current, keyword]);
    setKeywordDraft('');
  };
  const addAuthor = () => setAuthors(current => [...current, `Author ${current.length + 1}`]);

  const draftPayload = () => ({ draftId: draftId || undefined, journalName: journal, articleType, membershipId, language, requirements, title, abstract, keywords, authors });

  const persistDraft = async () => {
    const response = await fetch('/api/author/submissions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(draftPayload()),
    });
    const result = await response.json().catch(() => null) as { item?: { id: string }; error?: string } | null;
    if (!response.ok || !result?.item) throw new Error(result?.error || 'Could not save this draft.');
    setDraftId(result.item.id);
    const url = new URL(window.location.href);
    url.searchParams.set('draft', result.item.id);
    window.history.replaceState(null, '', url);
    return result.item.id;
  };

  const saveDraft = async () => {
    setSaving(true);
    setNotice('');
    try {
      const id = await persistDraft();
      await uploadSelectedFiles(id);
      setNotice('Draft saved to your Scholara account. You can return to it from My Submissions.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Draft could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const uploadSelectedFiles = async (id: string) => {
    if (!files.length) return;
    const form = new FormData();
    files.forEach(file => form.append('files', file));
    form.append('fileTypes', JSON.stringify(files.map((file, index) => fileType[file.name] ?? (index === 0 && existingFiles.length === 0 ? 'Article text' : 'Figure'))));
    const response = await fetch(`/api/author/submissions/${encodeURIComponent(id)}/files`, { method: 'POST', credentials: 'same-origin', body: form });
    const result = await response.json().catch(() => null) as { files?: Array<{ id: string; fileName: string; fileSize: number; fileType: string }>; error?: string } | null;
    if (!response.ok) throw new Error(result?.error || 'Could not upload the selected files.');
    setExistingFiles(current => [...current, ...(result?.files || [])]);
    setFiles([]);
  };

  const submitManuscript = async () => {
    if (!requirementsComplete) {
      setNotice('Please confirm each submission requirement before continuing.');
      return;
    }
    if (!title.trim() || !abstract.trim() || wordCount > 250) {
      setNotice(!title.trim() ? 'Enter a manuscript title before continuing.' : !abstract.trim() ? 'Enter an abstract before continuing.' : 'Keep the abstract within 250 words before continuing.');
      return;
    }
    setSubmitting(true);
    setNotice('');
    try {
      const id = await persistDraft();
      await uploadSelectedFiles(id);
      const response = await fetch(`/api/author/submissions/${encodeURIComponent(id)}/submit`, { method: 'POST', credentials: 'same-origin' });
      const result = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(result?.error || 'Could not submit this manuscript.');
      setNotice('Your manuscript was submitted successfully.');
      setStep(5);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not submit this manuscript.');
    } finally {
      setSubmitting(false);
    }
  };

  return <div className={`submission-portal${menuOpen ? ' submission-portal--menu-open' : ''}`}>
    <aside className="submission-sidebar">
      <Link className="submission-brand" href="/"><span aria-hidden="true">S</span>Scholara</Link>
      <Link className="submission-create" href="/dashboard/author/new-submission"><span aria-hidden="true">＋</span>Create / Submit</Link>
      <nav aria-label="Author portal navigation">
        <Link href="/dashboard/author"><PortalIcon name="dashboard" />Dashboard</Link>
        <Link href="/dashboard/author/submissions"><PortalIcon name="submissions" />My Submissions</Link>
        <Link href="/dashboard/author/new-submission" aria-current="page" className="is-active"><PortalIcon name="upload" />New Submission</Link>
        <Link href="/dashboard/author#invoices"><PortalIcon name="invoices" />Invoices</Link>
        <Link href="/membership"><PortalIcon name="membership" />Membership</Link>
        <Link href="/dashboard/author#activity"><PortalIcon name="notifications" />Notifications</Link>
        <Link href="/dashboard/author#profile"><PortalIcon name="profile" />Profile</Link>
        <Link href="/contact"><PortalIcon name="help" />Help</Link>
      </nav>
      <div className="submission-account"><span className="submission-avatar">{user?.photoURL ? <img src={user.photoURL} alt="" /> : (user?.displayName || user?.email || 'Author').split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join('')}</span><span><strong>{user?.displayName || user?.email || 'Author'}</strong><small>Author account</small></span><button type="button" aria-label="Account options">⌄</button></div>
    </aside>
    {menuOpen && <button className="submission-scrim" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}

    <div className="submission-main">
        <header className="submission-topbar">
        <button className="submission-menu-toggle" type="button" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(open => !open)}>☰</button>
        <div className="submission-breadcrumb"><Link href="/">Scholara</Link><span aria-hidden="true">/</span><Link href="/dashboard/author">Author Dashboard</Link><span aria-hidden="true">/</span><span>New Submission</span></div>
        <label className="submission-search"><PortalIcon name="search" /><span className="visually-hidden">Search manuscripts, IDs, or journals</span><input type="search" placeholder="Search manuscripts, IDs, or journals..." /></label>
        <div className="submission-top-actions"><button type="button" aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggleTheme}><svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d={theme === 'dark' ? 'M12 3a1 1 0 0 1 1 1v1a1 1 0 1 1-2 0V4a1 1 0 0 1 1-1Zm0 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm0 3a1 1 0 0 1-1-1v-1a1 1 0 1 1 2 0v1a1 1 0 0 1-1 1ZM3 12a1 1 0 0 1 1-1h1a1 1 0 1 1 0 2H4a1 1 0 0 1-1-1Zm15 0a1 1 0 0 1 1-1h1a1 1 0 1 1 0 2h-1a1 1 0 0 1-1-1Z' : 'M9.37 5.51a7 7 0 0 0 9.12 9.12A9 9 0 1 1 9.37 5.5Z'} /></svg></button><span className="submission-avatar submission-avatar--small" role="img" aria-label="Prof. Marcus Vance"><img src="/images/avatar-marcus.jpg" alt="" /></span></div>
      </header>

      <main id="main-content" className="submission-content">
        <a className="submission-skip" href="#main-content">Skip to content</a>
        <div className="submission-page-heading">
          <div><p className="eyebrow">AUTHOR WORKSPACE</p><h1>New Manuscript Submission</h1><p>Complete the 5-step wizard to submit your manuscript for peer review.</p></div>
          <div className="submission-heading-actions"><button className="submission-secondary-button" type="button" onClick={saveDraft} disabled={saving || submitting}>{saving ? 'Saving…' : 'Save draft'}</button><button className="submission-primary-button" type="button" onClick={() => { if (step < 4) continueStep(); else if (step === 4) void submitManuscript(); else window.location.assign('/dashboard/author'); }} disabled={saving || submitting}>{submitting ? 'Submitting…' : step < 4 ? 'Continue' : step === 4 ? 'Submit manuscript' : 'Return to dashboard'} <span aria-hidden="true">→</span></button></div>
        </div>

        <nav className="submission-stepper" aria-label="Submission steps">
          {steps.map((item, index) => <button key={item} type="button" aria-current={step === index + 1 ? 'step' : undefined} className={step === index + 1 ? 'is-current' : step > index + 1 ? 'is-complete' : ''} onClick={() => { setStep(index + 1); setNotice(''); }}><span className="submission-step-number">{step > index + 1 ? '✓' : index + 1}</span><span>{item}</span></button>)}
        </nav>

        {notice && <p className="submission-notice" role="status">{notice}</p>}
        {step === 1 && <>
          <section className="submission-card submission-start-card" aria-labelledby="start-title">
            <div className="submission-card-heading"><div><p className="eyebrow">STEP 1 OF 5</p><h2 id="start-title">Journal, membership &amp; requirements</h2></div><span className="submission-save-status">Draft · Not submitted</span></div>
            <div className="submission-fields">
              <label className="submission-field"><span>Target journal</span><select value={journal} onChange={event => setJournal(event.target.value)}>{journals.map(item => <option key={item}>{item}</option>)}</select></label>
              <label className="submission-field"><span>Section / article type</span><select value={articleType} onChange={event => setArticleType(event.target.value)}>{articleTypes.map(item => <option key={item}>{item}</option>)}</select></label>
              <label className="submission-field"><span>Membership ID <small>(for APC waiver)</small></span><div className="submission-membership-field"><input value={membershipId} onChange={event => setMembershipId(event.target.value)} placeholder="Enter membership ID" /><span className="submission-waiver">Check at submission</span></div></label>
              <label className="submission-field"><span>Language</span><select value={language} onChange={event => setLanguage(event.target.value)}><option>English (US/UK)</option><option>English (US)</option><option>English (UK)</option></select></label>
            </div>
            <fieldset className="submission-requirements"><legend>Submission requirements checklist</legend>
              {['The submission has not been previously published or is not under consideration elsewhere.', 'Figures meet 300+ DPI resolution and ethical approvals are declared.', 'I consent to Scholara’s privacy policy and peer-review data processing.'].map((requirement, index) => <label key={requirement}><input type="checkbox" checked={requirements[index]} onChange={event => setRequirements(current => current.map((value, i) => i === index ? event.target.checked : value))} /><span>{requirement}</span></label>)}
            </fieldset>
            <div className="submission-card-footer"><p>Save your draft to your Scholara account and return to finish it later.</p><button className="submission-primary-button" type="button" onClick={continueStep}>Continue to files <span aria-hidden="true">→</span></button></div>
          </section>
          <div className="submission-preview-grid">
            <section className="submission-card submission-preview-card" aria-labelledby="upload-preview-title"><div className="submission-card-heading"><h2 id="upload-preview-title">Step 2: Upload files</h2><span className="submission-preview-tag">Next</span></div><button className="submission-dropzone" type="button" onClick={() => inputRef.current?.click()}><span className="submission-upload-icon" aria-hidden="true">↑</span><strong>Drag &amp; drop your files here</strong><span>DOCX, LaTeX, or high-resolution figures</span><span className="submission-browse">Browse files</span></button></section>
            <section className="submission-card submission-preview-card" aria-labelledby="metadata-preview-title"><div className="submission-card-heading"><h2 id="metadata-preview-title">Step 3: Enter metadata</h2><span className="submission-preview-tag">After upload</span></div><div className="submission-metadata-preview"><span aria-hidden="true">Aa</span><div><strong>Manuscript title, abstract, authors &amp; keywords</strong><p>Describe your work and list all contributing authors.</p></div></div></section>
          </div>
        </>}

        {step === 2 && <section className="submission-card submission-stage-card" aria-labelledby="upload-title"><p className="eyebrow">STEP 2 OF 5</p><h2 id="upload-title">Upload your manuscript files</h2><p className="submission-stage-description">Add your manuscript and supporting files. Choose a file type for each one.</p><input ref={inputRef} className="submission-file-input" type="file" multiple accept=".doc,.docx,.tex,.pdf,.tif,.tiff,.png,.jpg,.jpeg,.eps,.zip" onChange={updateFiles} aria-label="Choose manuscript files" /><button className="submission-dropzone submission-dropzone--large" type="button" onClick={() => inputRef.current?.click()}><span className="submission-upload-icon" aria-hidden="true">↑</span><strong>Drag &amp; drop DOCX, LaTeX, or high-resolution figures here</strong><span>Or choose files from your device</span><span className="submission-browse">Browse files</span></button>{existingFiles.length > 0 && <ul className="submission-file-list" aria-label="Files already uploaded">{existingFiles.map(file => <li key={file.id}><span className="submission-file-symbol" aria-hidden="true">▤</span><span className="submission-file-name"><strong>{file.fileName}</strong><small>{(file.fileSize / 1024 / 1024).toFixed(2)} MB · uploaded</small></span><span>{file.fileType}</span></li>)}</ul>}{files.length > 0 && <ul className="submission-file-list" aria-label="Selected files">{files.map((file, index) => <li key={`${file.name}-${index}`}><span className="submission-file-symbol" aria-hidden="true">▤</span><span className="submission-file-name"><strong>{file.name}</strong><small>{(file.size / 1024 / 1024).toFixed(2)} MB</small></span><label className="visually-hidden" htmlFor={`file-type-${index}`}>File type for {file.name}</label><select id={`file-type-${index}`} value={fileType[file.name] ?? (index === 0 && existingFiles.length === 0 ? 'Article text' : 'Figure')} onChange={event => setFileType(current => ({ ...current, [file.name]: event.target.value }))}><option>Article text</option><option>Figure</option><option>Supplementary material</option><option>Cover letter</option></select><button type="button" aria-label={`Remove ${file.name}`} onClick={() => setFiles(current => current.filter((_, itemIndex) => itemIndex !== index))}>×</button></li>)}</ul>}<p className="submission-file-guidance">Accepted formats: DOCX, TEX, PDF, TIFF, PNG, JPEG, EPS, ZIP. Files are stored securely with your author account.</p><div className="submission-card-footer"><button className="submission-secondary-button" type="button" onClick={() => setStep(1)}>Back</button><button className="submission-primary-button" type="button" onClick={continueStep}>Continue to metadata <span aria-hidden="true">→</span></button></div></section>}

        {step === 3 && <section className="submission-card submission-stage-card" aria-labelledby="metadata-title"><p className="eyebrow">STEP 3 OF 5</p><h2 id="metadata-title">Enter manuscript metadata</h2><p className="submission-stage-description">This information helps editors and reviewers understand your submission.</p><div className="submission-metadata-fields"><label className="submission-field"><span>Manuscript title</span><input value={title} onChange={event => setTitle(event.target.value)} placeholder="Enter the full title of your manuscript" required /></label><label className="submission-field"><span>Abstract <small>{wordCount} / 250 words</small></span><textarea rows={6} maxLength={5000} value={abstract} onChange={event => setAbstract(event.target.value)} placeholder="Write a concise summary of your research, methods, results, and conclusions." /></label><div className="submission-keyword-block"><span>Keywords</span><div className="submission-keyword-list">{keywords.map(keyword => <span className="submission-keyword" key={keyword}>{keyword}<button type="button" aria-label={`Remove ${keyword}`} onClick={() => setKeywords(current => current.filter(item => item !== keyword))}>×</button></span>)}</div><div className="submission-keyword-add"><label className="visually-hidden" htmlFor="keyword-draft">Add keyword</label><input id="keyword-draft" value={keywordDraft} onChange={event => setKeywordDraft(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); addKeyword(); } }} placeholder="Add a keyword" /><button type="button" disabled={!keywordDraft.trim()} onClick={addKeyword}>Add</button></div></div><div className="submission-authors"><div><strong>Authors ({authors.length})</strong><span>{authors.join(' · ')}</span></div><button type="button" onClick={addAuthor}>＋ Add author</button></div></div><div className="submission-card-footer"><button className="submission-secondary-button" type="button" onClick={() => setStep(2)}>Back</button><button className="submission-primary-button" type="button" onClick={continueStep}>Continue to confirmation <span aria-hidden="true">→</span></button></div></section>}

        {step === 4 && <section className="submission-card submission-stage-card" aria-labelledby="confirm-title"><p className="eyebrow">STEP 4 OF 5</p><h2 id="confirm-title">Review and confirm your submission</h2><p className="submission-stage-description">Please review the details below before submitting your manuscript.</p><dl className="submission-review-summary"><div><dt>Journal</dt><dd>{journal}</dd></div><div><dt>Article type</dt><dd>{articleType}</dd></div><div><dt>Manuscript title</dt><dd>{title || 'Not provided'}</dd></div><div><dt>Authors</dt><dd>{authors.join(', ')}</dd></div><div><dt>Files</dt><dd>{[...existingFiles.map(file => file.fileName), ...files.map(file => file.name)].join(', ') || 'No files added'}</dd></div><div><dt>Membership ID</dt><dd>{membershipId || 'None provided'}</dd></div></dl><p className="submission-stage-description">Your manuscript and files will be stored in your Scholara author account.</p><div className="submission-card-footer"><button className="submission-secondary-button" type="button" onClick={() => setStep(3)}>Back to metadata</button><button className="submission-primary-button" type="button" disabled={submitting} onClick={() => void submitManuscript()}>{submitting ? 'Submitting…' : 'Submit manuscript'} <span aria-hidden="true">→</span></button></div></section>}

        {step === 5 && <section className="submission-card submission-stage-card submission-next-steps" aria-labelledby="next-title"><span className="submission-complete-mark" aria-hidden="true">✓</span><p className="eyebrow">STEP 5 OF 5</p><h2 id="next-title">What happens next</h2><p className="submission-stage-description">After submission, you can track editorial checks, peer review, and publication progress from your author dashboard.</p><ol><li><strong>Editorial checks</strong><span>We check your files and submission details for completeness.</span></li><li><strong>Peer review</strong><span>Editors invite reviewers and keep you updated as reports arrive.</span></li><li><strong>Decision</strong><span>See the editorial decision and any requested revisions in your dashboard.</span></li></ol><Link className="submission-primary-button" href="/dashboard/author">Return to author dashboard <span aria-hidden="true">→</span></Link></section>}
      </main>
    </div>
  </div>;
}
