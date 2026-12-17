'use client';

import { useState } from 'react';
import Link from 'next/link';
import './AuthorDashboard.scss';

const nav = [
  { icon: 'dashboard', label: 'Dashboard', href: '/dashboard/author', active: true },
  { icon: 'description', label: 'My Submissions', href: '#submissions' },
  { icon: 'upload', label: 'New Submission', href: '/dashboard/author/new-submission' },
  { icon: 'receipt', label: 'Invoices', href: '/dashboard/author/invoices' },
  { icon: 'membership', label: 'Membership', href: '/dashboard/author/membership' },
  { icon: 'notifications', label: 'Notifications', href: '#activity' },
  { icon: 'person', label: 'Profile', href: '#profile' },
  { icon: 'help', label: 'Help', href: '/contact' },
];
const submissions = [
  { title: 'Liquid Biopsy Panels in Stage I NSCLC', journal: 'J. Cancer Research', stage: 'Production', tone: 'green', activity: '2h ago', action: 'Track', href: '#submission', actionHref: '#submission' },
  { title: 'Adaptive Dose Escalation in Phase II Trials', journal: 'J. Cancer Research', stage: 'Revision Needed', tone: 'orange', activity: '1d ago', action: 'Respond', href: '/dashboard/author/submissions/SCH-2026-815', actionHref: '/dashboard/author/submissions/SCH-2026-815/revision' },
  { title: 'Automated Histopathology Segmentation', journal: 'Applied Neural Eng.', stage: 'Under Review', tone: 'blue', activity: '3d ago', action: 'Track', href: '#submission', actionHref: '#submission' },
];

const iconPaths: Record<string, string> = {
  dashboard: 'M3 3h8v8H3z M13 3h8v5h-8z M13 10h8v11h-8z M3 13h8v8H3z',
  description: 'M6 3h9l4 4v14H6z M15 3v5h4 M9 12h7 M9 16h7',
  upload: 'M12 16V4 M7 9l5-5 5 5 M4 16v4h16v-4',
  receipt: 'M5 3h14v18l-3-2-4 2-4-2-3 2z M8 8h8 M8 12h8 M8 16h4',
  membership: 'M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  notifications: 'M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',
  person: 'M20 21a8 8 0 0 0-16 0 M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  help: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M9.5 9a2.5 2.5 0 1 1 4.2 1.8c-1.2 1-1.7 1.3-1.7 2.7 M12 17.5h.01',
  search: 'M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5z M10.5 14a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z',
  moon: 'M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5 8.5 8.5 0 1 0 20.5 15.5z',
  schedule: 'M12 7v5l3 2 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  edit: 'M12 20h9 M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4z',
  check: 'M20 6 9 17l-5-5 M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
  books: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20 M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z',
};

function Icon({ name, className = '' }: { name: string; className?: string }) {
  return <svg className={`dashboard-icon ${className}`} aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d={iconPaths[name]} /></svg>;
}

export function AuthorDashboard() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
  };
  return <div className="author-dashboard">
    <aside className={`dashboard-sidebar${menuOpen ? ' dashboard-sidebar--open' : ''}`}>
      <Link className="dashboard-brand" href="/"><span aria-hidden="true">S</span>Scholara</Link>
      <Link className="dashboard-create" href="/dashboard/author/new-submission"><span aria-hidden="true">＋</span>Create / Submit</Link>
      <nav aria-label="Author dashboard navigation">{nav.map(item => <Link className={item.active ? 'is-active' : ''} href={item.href} key={item.label} aria-current={item.active ? 'page' : undefined}><Icon name={item.icon} />{item.label}{item.label === 'Notifications' && <i aria-label="3 unread">3</i>}</Link>)}</nav>
      <div className="dashboard-account"><span className="dashboard-avatar"><img src="/images/avatar-marcus.jpg" alt="" /></span><span><strong>Marcus Vance</strong><small>Author account</small></span><button type="button" aria-label="Account options">⌄</button></div>
    </aside>
    {menuOpen && <button className="dashboard-scrim" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <div className="dashboard-main"><header className="dashboard-topbar"><button className="dashboard-menu-toggle" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><span aria-hidden="true">☰</span></button><div className="dashboard-breadcrumb"><Link href="/">Scholara</Link><span>/</span><span>Author Dashboard</span></div><div className="dashboard-top-actions"><button type="button" aria-label="Search"><Icon name="search" /></button><button type="button" aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggleTheme}><Icon name="moon" /></button><button type="button" aria-label="Notifications, 3 unread"><Icon name="notifications" /><i /></button><span className="dashboard-top-avatar"><img src="/images/avatar-marcus.jpg" alt="Prof. Marcus Vance" /></span></div></header>
      <main className="dashboard-content"><section className="dashboard-welcome"><div><h1>Welcome back, Prof. Marcus Vance</h1><p>You have 2 manuscripts in review and 1 galley proof awaiting approval.</p></div><Link className="dashboard-primary-button" href="/dashboard/author/new-submission"><span aria-hidden="true">＋</span> New Submission</Link></section>
      <section className="dashboard-stat-grid" aria-label="Manuscript summary"><article><Icon className="dashboard-stat-icon dashboard-stat-icon--teal" name="description" /><span>Active</span><strong>4</strong><small>manuscripts</small></article><article><Icon className="dashboard-stat-icon dashboard-stat-icon--blue" name="schedule" /><span>Under Review</span><strong>2</strong><small>awaiting decisions</small></article><article><Icon className="dashboard-stat-icon dashboard-stat-icon--orange" name="edit" /><span>Revision Needed</span><strong>1</strong><small>author action</small></article><article><Icon className="dashboard-stat-icon dashboard-stat-icon--green" name="check" /><span>Accepted</span><strong>1</strong><small>this year</small></article><article><Icon className="dashboard-stat-icon dashboard-stat-icon--purple" name="books" /><span>Published</span><strong>12</strong><small>all time</small></article></section>
      <div className="dashboard-upper-grid"><section className="dashboard-membership" id="membership"><div className="dashboard-card-heading"><h2>Active Membership</h2><span className="membership-status"><i /> ACTIVE</span></div><div className="membership-plan"><span className="membership-plan__symbol" aria-hidden="true">✦</span><div><strong>ETH/ONC/2027</strong><span>Individual Author Plan (2-Year)</span></div></div><p className="membership-remaining"><strong>318</strong> days remaining <span>· Unlimited APC waivers</span></p><div className="membership-meter"><span /></div><Link href="#membership-details">Manage membership <span aria-hidden="true">→</span></Link></section>
      <section className="dashboard-tasks"><div className="dashboard-card-heading"><h2>Action required</h2><span className="task-count">2 tasks</span></div><article><span className="task-warning" aria-hidden="true">!</span><div><small>Due in 36h</small><strong>Approve galley proof for #SCH-2026-792</strong><Link href="/dashboard/author/proofs/SCH-2026-792">Review proof →</Link></div></article><article><span className="task-warning" aria-hidden="true">!</span><div><small>Due 24 Dec</small><strong>Submit minor revision for #SCH-2026-815</strong><Link href="/dashboard/author/submissions/SCH-2026-815/revision">Upload revision →</Link></div></article></section></div>
      <section className="dashboard-submissions" id="submissions"><div className="dashboard-card-heading"><div><h2>My Submissions</h2><p>Track the progress of your manuscripts</p></div><Link href="#all-submissions">View all submissions →</Link></div><div className="submission-table-wrap"><table><thead><tr><th scope="col">MANUSCRIPT</th><th scope="col">JOURNAL</th><th scope="col">STAGE</th><th scope="col">ACTIVITY</th><th scope="col"><span className="visually-hidden">Action</span></th></tr></thead><tbody>{submissions.map(item => <tr key={item.title}><th scope="row"><Link href={item.href}>{item.title}</Link></th><td>{item.journal}</td><td><span className={`submission-stage submission-stage--${item.tone}`}>{item.stage}</span></td><td>{item.activity}</td><td><Link className="submission-action" href={item.actionHref}>{item.action} →</Link></td></tr>)}</tbody></table></div></section>
      <section className="dashboard-activity" id="activity"><div className="dashboard-card-heading"><h2>Recent activity</h2><Link href="#activity">View all</Link></div><ul><li><span className="activity-dot activity-dot--teal"/><p><strong>Galley proof uploaded</strong> for #SCH-2026-792 <time>2h ago</time></p></li><li><span className="activity-dot activity-dot--blue"/><p><strong>Reviewer 2 submitted report</strong> for #SCH-2026-815 <time>1d ago</time></p></li><li><span className="activity-dot activity-dot--green"/><p><strong>Invoice #INV-9041 waived</strong> via Membership ID <time>4d ago</time></p></li></ul></section>
      </main></div>
  </div>;
}
