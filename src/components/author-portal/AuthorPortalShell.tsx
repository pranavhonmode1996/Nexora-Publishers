'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import './AuthorPortalShell.scss';

type PortalSection = 'dashboard' | 'submissions' | 'new' | 'invoices' | 'membership' | 'notifications' | 'profile' | 'invitations' | 'active' | 'completed' | 'settings' | 'reviewers' | 'issues' | 'reports';
type Props = { active: PortalSection; children: ReactNode; currentPage: string; variant?: 'author' | 'reviewer' | 'editor'; journalFilter?: string; sectionFilter?: string; journalOptions?: string[]; showSectionFilter?: boolean; onJournalFilterChange?: (value: string) => void; onSectionFilterChange?: (value: string) => void; userName?: string; userAvatar?: string };

const authorItems: { id: PortalSection | 'help'; label: string; href: string; icon: string }[] = [
  { id: 'dashboard', label: 'Dashboard', href: '/dashboard/author', icon: 'dashboard' },
  { id: 'submissions', label: 'My Submissions', href: '/dashboard/author/submissions', icon: 'description' },
  { id: 'new', label: 'New Submission', href: '/dashboard/author/new-submission', icon: 'upload_file' },
  { id: 'invoices', label: 'Invoices', href: '/dashboard/author/invoices', icon: 'receipt' },
  { id: 'membership', label: 'Membership', href: '/dashboard/author/membership', icon: 'membership' },
  { id: 'notifications', label: 'Notifications', href: '/dashboard/author#activity', icon: 'notifications' },
  { id: 'profile', label: 'Profile', href: '/dashboard/author#profile', icon: 'person' },
  { id: 'help', label: 'Help', href: '/contact', icon: 'help' },
];
const reviewerItems: { id: PortalSection | 'help'; label: string; href: string; icon: string }[] = [
  { id: 'dashboard', label: 'Dashboard', href: '/dashboard/reviewer', icon: 'dashboard' },
  { id: 'invitations', label: 'Invitations', href: '#invitations', icon: 'description' },
  { id: 'active', label: 'Active Reviews', href: '#active', icon: 'upload_file' },
  { id: 'completed', label: 'Completed', href: '#completed', icon: 'membership' },
  { id: 'profile', label: 'Profile', href: '#profile', icon: 'person' },
  { id: 'settings', label: 'Settings', href: '#settings', icon: 'help' },
];
const editorItems: { id: PortalSection | 'help'; label: string; href: string; icon: string }[] = [
  { id: 'dashboard', label: 'Dashboard', href: '/dashboard/editor', icon: 'dashboard' },
  { id: 'submissions', label: 'Submissions', href: '/dashboard/editor#submissions', icon: 'description' },
  { id: 'reviewers', label: 'Reviewers', href: '/dashboard/editor#reviewers', icon: 'person' },
  { id: 'issues', label: 'Issues', href: '/dashboard/editor/issues', icon: 'membership' },
  { id: 'reports', label: 'Reports', href: '/dashboard/editor#reports', icon: 'receipt' },
  { id: 'settings', label: 'Settings', href: '/dashboard/editor#settings', icon: 'help' },
];

const paths: Record<string, string> = {
  dashboard: 'M3 3h8v8H3z M13 3h8v5h-8z M13 10h8v11h-8z M3 13h8v8H3z',
  description: 'M6 3h9l4 4v14H6z M15 3v5h4 M9 12h7 M9 16h7',
  upload_file: 'M12 16V4 M7 9l5-5 5 5 M4 16v4h16v-4',
  receipt: 'M5 3h14v18l-3-2-4 2-4-2-3 2z M8 8h8 M8 12h8 M8 16h4',
  membership: 'M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  notifications: 'M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',
  person: 'M20 21a8 8 0 0 0-16 0 M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  help: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M9.5 9a2.5 2.5 0 1 1 4.2 1.8c-1.2 1-1.7 1.3-1.7 2.7 M12 17.5h.01',
  search: 'M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5z M10.5 14a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z',
};

function Icon({ name }: { name: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d={paths[name]} /></svg>;
}

export function AuthorPortalShell({ active, children, currentPage, variant = 'author', journalFilter = 'All Journals', sectionFilter = 'All Sections', journalOptions, showSectionFilter = true, onJournalFilterChange, onSectionFilterChange, userName = 'Author', userAvatar = '' }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [query, setQuery] = useState('');
  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
  };

  return <div className={`author-portal${menuOpen ? ' author-portal--menu-open' : ''}`}>
    <aside className="author-portal__sidebar">
      <Link className="author-portal__brand" href="/"><span aria-hidden="true">S</span>{variant === 'editor' ? 'Scholara Editor' : 'Scholara'}</Link>
      {variant === 'author' && <Link className="author-portal__create" href="/dashboard/author/new-submission"><span aria-hidden="true">＋</span>Create / Submit</Link>}
      <nav aria-label={variant === 'reviewer' ? 'Reviewer navigation' : variant === 'editor' ? 'Editor navigation' : 'Author portal navigation'}>{(variant === 'reviewer' ? reviewerItems : variant === 'editor' ? editorItems : authorItems).map(item => <Link key={item.id} href={item.href} className={active === item.id ? 'is-active' : ''} aria-current={active === item.id ? 'page' : undefined}><Icon name={item.icon} />{item.label}</Link>)}</nav>
      <div className="author-portal__account"><span className="author-portal__avatar author-portal__avatar--initials" aria-hidden="true">{variant === 'reviewer' ? 'RV' : variant === 'editor' ? <img src="/images/avatar-elena.jpg" alt="" /> : userAvatar ? <img src={userAvatar} alt="" /> : userName.split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join('') || 'A'}</span><span><strong>{variant === 'reviewer' ? 'Reviewer account' : variant === 'editor' ? 'Dr. Elena Rostova' : userName}</strong><small>{variant === 'reviewer' ? 'Verified reviewer' : variant === 'editor' ? 'Section editor' : 'Author account'}</small></span><button type="button" aria-label="Account options">⌄</button></div>
    </aside>
    {menuOpen && <button className="author-portal__scrim" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <div className="author-portal__main">
      <header className="author-portal__topbar">
        <button className="author-portal__menu-toggle" type="button" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(open => !open)}>☰</button>
        <div className="author-portal__breadcrumb"><Link href="/">Scholara</Link><span aria-hidden="true">/</span><Link href="/dashboard/author">Author Dashboard</Link><span aria-hidden="true">/</span><span>{currentPage}</span></div>
        {variant === 'editor' ? <div className="author-portal__filters"><label><span className="visually-hidden">Filter journal</span><select value={journalFilter} onChange={event => onJournalFilterChange?.(event.target.value)}><option>All Journals</option>{(journalOptions ?? ['J. Cancer Research', 'Cardiovascular Horizons']).map((option) => <option key={option}>{option}</option>)}</select></label>{showSectionFilter && <label><span className="visually-hidden">Filter section</span><select value={sectionFilter} onChange={event => onSectionFilterChange?.(event.target.value)}><option>All Sections</option><option>Oncology</option><option>Cardiology</option><option>Neuroscience</option></select></label>}</div> : <label className="author-portal__search"><Icon name="search" /><span className="visually-hidden">Search manuscripts, IDs, or journals</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={variant === 'reviewer' ? 'Search assigned manuscripts...' : 'Search manuscripts, IDs, or journals...'} /></label>}
        <div className="author-portal__actions"><button type="button" aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggleTheme}><svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d={theme === 'dark' ? 'M12 3a1 1 0 0 1 1 1v1a1 1 0 1 1-2 0V4a1 1 0 0 1 1-1Zm0 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm0 3a1 1 0 0 1-1-1v-1a1 1 0 1 1 2 0v1a1 1 0 0 1-1 1ZM3 12a1 1 0 0 1 1-1h1a1 1 0 1 1 0 2H4a1 1 0 0 1-1-1Zm15 0a1 1 0 0 1 1-1h1a1 1 0 0 1 1 2h-1a1 1 0 0 1-1-1Z' : 'M9.37 5.51a7 7 0 0 0 9.12 9.12A9 9 0 1 1 9.37 5.5Z'} /></svg></button><span className="author-portal__avatar author-portal__avatar--small" role="img" aria-label={variant === 'author' ? userName : variant === 'editor' ? 'Dr. Elena Rostova' : 'Reviewer account'}>{variant === 'author' ? userAvatar ? <img src={userAvatar} alt="" /> : userName.split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join('') || 'A' : variant === 'editor' ? <img src="/images/avatar-elena.jpg" alt="" /> : 'RV'}</span></div>
      </header>
      <main id="main-content" className="author-portal__content">{children}</main>
    </div>
  </div>;
}
