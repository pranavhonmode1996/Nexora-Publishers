'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { AuthorActivity, AuthorManuscript, AuthorNotification, AuthorTask } from '@/lib/data/author';
import './AuthorDashboard.scss';

type DashboardStats = { total: number; active: number; underReview: number; revisionRequested: number; accepted: number; published: number; drafts: number };
type DashboardSubmission = AuthorManuscript & { updatedLabel: string };
type DashboardActivity = AuthorActivity & { createdLabel: string };
type DashboardMembership = { id: string; planName: string; status: string; expiresAt: number; benefits: string[]; daysRemaining: number } | null;
type Props = {
  userName: string;
  userAvatar: string;
  stats: DashboardStats;
  submissions: DashboardSubmission[];
  notifications: AuthorNotification[];
  unreadCount: number;
  activity: DashboardActivity[];
  membership: DashboardMembership;
  tasks: AuthorTask[];
};

const nav = [
  { icon: 'dashboard', label: 'Dashboard', href: '/dashboard/author' },
  { icon: 'description', label: 'My Submissions', href: '/dashboard/author/submissions' },
  { icon: 'upload', label: 'New Submission', href: '/dashboard/author/new-submission' },
  { icon: 'receipt', label: 'Invoices', href: '/dashboard/author/invoices' },
  { icon: 'membership', label: 'Membership', href: '/dashboard/author/membership' },
  { icon: 'notifications', label: 'Notifications', href: '/dashboard/author#activity' },
  { icon: 'person', label: 'Profile', href: '/dashboard/author#profile' },
  { icon: 'help', label: 'Help', href: '/contact' },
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

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() || '').join('') || 'A';
}

function statusBadge(status: AuthorManuscript['status']) {
  const labels: Record<AuthorManuscript['status'], string> = {
    DRAFT: 'Draft', SUBMITTED: 'Submitted', UNDER_REVIEW: 'Under Review', REVISION_REQUESTED: 'Revision Needed',
    ACCEPTED: 'Accepted', REJECTED: 'Rejected', PUBLISHED: 'Published', WITHDRAWN: 'Withdrawn',
  };
  const tone = status === 'PUBLISHED' || status === 'ACCEPTED' ? 'green' : status === 'REVISION_REQUESTED' ? 'orange' : 'blue';
  return { label: labels[status], tone };
}

export function AuthorDashboard({ userName, userAvatar, stats, submissions, notifications: initialNotifications, unreadCount: initialUnread, activity, membership, tasks }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [unreadCount, setUnreadCount] = useState(initialUnread);
  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
  };

  useEffect(() => {
    const timer = window.setInterval(async () => {
      try {
        const response = await fetch('/api/notifications/unread-count', { cache: 'no-store' });
        if (response.ok) {
          const result = await response.json() as { unreadCount?: number };
          if (typeof result.unreadCount === 'number') setUnreadCount(result.unreadCount);
        }
      } catch { /* Keep the last known count when temporarily offline. */ }
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => { setNotifications(initialNotifications); setUnreadCount(initialUnread); }, [initialNotifications, initialUnread]);

  const openNotification = async (notification: AuthorNotification) => {
    if (!notification.isRead) {
      const response = await fetch(`/api/notifications/${encodeURIComponent(notification.id)}/read`, { method: 'PATCH' });
      if (response.ok) {
        setNotifications((items) => items.map((item) => item.id === notification.id ? { ...item, isRead: true } : item));
        setUnreadCount((count) => Math.max(0, count - 1));
      }
    }
    setNotificationOpen(false);
    router.push(notification.href || '/dashboard/author#activity');
  };

  const markAllRead = async () => {
    const response = await fetch('/api/notifications/read-all', { method: 'POST' });
    if (response.ok) {
      setNotifications((items) => items.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    }
  };

  const statusSummary = `${stats.underReview} manuscripts under review and ${tasks.length} action items require your attention.`;
  const remainingDays = membership?.daysRemaining ?? 0;

  return <div className="author-dashboard">
    <aside className={`dashboard-sidebar${menuOpen ? ' dashboard-sidebar--open' : ''}`}>
      <Link className="dashboard-brand" href="/"><span aria-hidden="true">S</span>Scholara</Link>
      <Link className="dashboard-create" href="/dashboard/author/new-submission"><span aria-hidden="true">＋</span>Create / Submit</Link>
      <nav aria-label="Author dashboard navigation">{nav.map((item) => {
        const active = item.href === '/dashboard/author' ? pathname === item.href : item.href.includes('#') ? false : pathname.startsWith(item.href);
        return <Link className={active ? 'is-active' : ''} href={item.href} key={item.label} aria-current={active ? 'page' : undefined}><Icon name={item.icon} />{item.label}{item.label === 'Notifications' && unreadCount > 0 && <i aria-label={`${unreadCount} unread`}>{unreadCount > 99 ? '99+' : unreadCount}</i>}</Link>;
      })}</nav>
      <div className="dashboard-account"><span className="dashboard-avatar" aria-hidden="true">{userAvatar ? <img src={userAvatar} alt="" /> : initials(userName)}</span><span><strong>{userName}</strong><small>Author account</small></span><button type="button" aria-label="Account options">⌄</button></div>
    </aside>
    {menuOpen && <button className="dashboard-scrim" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <div className="dashboard-main"><header className="dashboard-topbar"><button className="dashboard-menu-toggle" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><span aria-hidden="true">☰</span></button><div className="dashboard-breadcrumb"><Link href="/">Scholara</Link><span>/</span><span>Author Dashboard</span></div><div className="dashboard-top-actions"><button type="button" aria-label="Search submissions" onClick={() => router.push('/dashboard/author/submissions')}><Icon name="search" /></button><button type="button" aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggleTheme}><Icon name="moon" /></button><div className="dashboard-notification-wrap"><button type="button" aria-label={`Notifications, ${unreadCount} unread`} aria-expanded={notificationOpen} onClick={() => setNotificationOpen((open) => !open)}><Icon name="notifications" />{unreadCount > 0 && <i />}</button>{notificationOpen && <section className="dashboard-notification-menu" aria-label="Recent notifications"><div className="dashboard-notification-menu__heading"><strong>Notifications</strong><button type="button" onClick={markAllRead} disabled={unreadCount === 0}>Mark all read</button></div>{notifications.length ? notifications.map((item) => <button className={`dashboard-notification-item${item.isRead ? '' : ' is-unread'}`} key={item.id} type="button" onClick={() => void openNotification(item)}><strong>{item.title}</strong><span>{item.message}</span></button>) : <p className="dashboard-notification-empty">You’re all caught up.</p>}</section>}</div><span className="dashboard-top-avatar" aria-hidden="true">{userAvatar ? <img src={userAvatar} alt="" /> : initials(userName)}</span></div></header>
      <main className="dashboard-content"><section className="dashboard-welcome"><div><h1>Welcome back, {userName}</h1><p>{statusSummary}</p></div><Link className="dashboard-primary-button" href="/dashboard/author/new-submission"><span aria-hidden="true">＋</span> New Submission</Link></section>
      <section className="dashboard-stat-grid" aria-label="Manuscript summary"><article><Icon className="dashboard-stat-icon dashboard-stat-icon--teal" name="description" /><span>Active</span><strong>{stats.active}</strong><small>manuscripts</small></article><article><Icon className="dashboard-stat-icon dashboard-stat-icon--blue" name="schedule" /><span>Under Review</span><strong>{stats.underReview}</strong><small>awaiting decisions</small></article><article><Icon className="dashboard-stat-icon dashboard-stat-icon--orange" name="edit" /><span>Revision Needed</span><strong>{stats.revisionRequested}</strong><small>author action</small></article><article><Icon className="dashboard-stat-icon dashboard-stat-icon--green" name="check" /><span>Accepted</span><strong>{stats.accepted}</strong><small>awaiting next step</small></article><article><Icon className="dashboard-stat-icon dashboard-stat-icon--purple" name="books" /><span>Published</span><strong>{stats.published}</strong><small>all time</small></article></section>
      <div className="dashboard-upper-grid"><section className="dashboard-membership" id="membership"><div className="dashboard-card-heading"><h2>Active Membership</h2><span className="membership-status"><i /> {membership?.status ? membership.status.toUpperCase() : 'NONE'}</span></div>{membership ? <><div className="membership-plan"><span className="membership-plan__symbol" aria-hidden="true">✦</span><div><strong>{membership.id || membership.planName}</strong><span>{membership.planName}</span></div></div><p className="membership-remaining"><strong>{remainingDays}</strong> days remaining{membership.benefits[0] ? <span> · {membership.benefits[0]}</span> : null}</p><div className="membership-meter"><span style={{ width: `${Math.max(0, Math.min(100, remainingDays / 365 * 100))}%` }} /></div></> : <p className="dashboard-empty-copy">No membership details are linked to this account.</p>}<Link href="/dashboard/author/membership">Manage membership <span aria-hidden="true">→</span></Link></section>
      <section className="dashboard-tasks"><div className="dashboard-card-heading"><h2>Action required</h2><span className="task-count">{tasks.length} tasks</span></div>{tasks.length ? tasks.slice(0, 3).map((task) => <article key={task.id}><span className="task-warning" aria-hidden="true">!</span><div><small>{task.dueLabel || 'Action needed'}</small><strong>{task.title}</strong><Link href={task.href}>Review →</Link></div></article>) : <p className="dashboard-empty-copy">You have no outstanding author tasks.</p>}</section></div>
      <section className="dashboard-submissions" id="submissions"><div className="dashboard-card-heading"><div><h2>My Submissions</h2><p>Track the progress of your manuscripts</p></div><Link href="/dashboard/author/submissions">View all submissions →</Link></div><div className="submission-table-wrap"><table><thead><tr><th scope="col">MANUSCRIPT</th><th scope="col">JOURNAL</th><th scope="col">STAGE</th><th scope="col">ACTIVITY</th><th scope="col"><span className="visually-hidden">Action</span></th></tr></thead><tbody>{submissions.length ? submissions.map((item) => { const badge = statusBadge(item.status); return <tr key={item.id}><th scope="row"><Link href={`/dashboard/author/submissions/${encodeURIComponent(item.id)}`}>{item.title}<small className="dashboard-manuscript-number">{item.manuscriptNumber}</small></Link></th><td>{item.journalName}</td><td><span className={`submission-stage submission-stage--${badge.tone}`}>{badge.label}</span></td><td>{item.updatedLabel}</td><td><Link className="submission-action" href={`/dashboard/author/submissions/${encodeURIComponent(item.id)}`}>View →</Link></td></tr>; }) : <tr><td colSpan={5}><div className="dashboard-empty-state"><strong>No submissions yet</strong><span>Your submitted manuscripts will appear here.</span><Link href="/dashboard/author/new-submission">Start a submission →</Link></div></td></tr>}</tbody></table></div></section>
      <section className="dashboard-activity" id="activity"><div className="dashboard-card-heading"><h2>Recent activity</h2><button className="dashboard-mark-read" type="button" onClick={markAllRead} disabled={unreadCount === 0}>Mark all notifications read</button></div>{activity.length ? <ul>{activity.map((event) => <li key={`${event.manuscriptId}-${event.id}`}><span className={`activity-dot activity-dot--${event.toStatus === 'PUBLISHED' || event.toStatus === 'ACCEPTED' ? 'green' : event.toStatus === 'REVISION_REQUESTED' ? 'teal' : 'blue'}`} /><p><strong>{event.note || `${event.fromStatus ? `${event.fromStatus.replaceAll('_', ' ')} → ` : ''}${event.toStatus.replaceAll('_', ' ')}`}</strong> for <Link href={`/dashboard/author/submissions/${encodeURIComponent(event.manuscriptId)}`}>{event.manuscriptNumber}</Link><time>{event.createdLabel}</time></p></li>)}</ul> : <p className="dashboard-empty-copy">Submission updates will appear here.</p>}</section>
      </main></div>
  </div>;
}
