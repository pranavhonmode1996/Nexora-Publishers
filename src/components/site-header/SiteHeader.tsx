'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ActionLink } from '@/components/button/ActionLink';
import { useAuth } from '@/components/auth/AuthProvider';
import { getDashboardPath } from '@/lib/firebase/auth-client';
import './SiteHeader.scss';

const links = [
  ['Home', '/'],
  ['Journals', '/journals'],
  ['e-Books', '/ebooks'],
  ['Article Process', '/article-process'],
  ['Guidelines', '/author-guidelines'],
  ['Membership', '/membership'],
  ['Contact', '/contact'],
] as const;

export function SiteHeader() {
  const [dark, setDark] = useState(false);
  const [dashboardPath, setDashboardPath] = useState('/dashboard/author');
  const pathname = usePathname();
  const { user, loading, signOutCurrentUser } = useAuth();
  const verifiedUser = user?.emailVerified ? user : null;

  useEffect(() => {
    if (!verifiedUser) return;
    getDashboardPath(verifiedUser).then(setDashboardPath).catch(() => setDashboardPath('/dashboard/author'));
  }, [verifiedUser]);
  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
  };
  return <header className="site-header"><div className="site-header__inner">
    <Link className="brand" href="/" aria-label="Scholara home"><span className="brand__mark" aria-hidden="true">S</span><span>Scholara</span></Link>
    <nav className="site-nav" aria-label="Primary navigation">{links.map(([label, href]) => <Link href={href} key={label} aria-current={pathname === href ? 'page' : undefined}>{label}</Link>)}</nav>
    <div className="site-header__actions">
      <button className="theme-toggle" type="button" onClick={toggleTheme} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} aria-pressed={dark}>{dark ? '☀' : '☾'}</button>
      {verifiedUser ? <details className="account-menu">
        <summary><span className="account-menu__avatar" aria-hidden="true">{(verifiedUser.displayName || verifiedUser.email || 'S').slice(0, 1).toUpperCase()}</span><span>{verifiedUser.displayName || verifiedUser.email}</span></summary>
        <div className="account-menu__panel"><Link href={dashboardPath}>Dashboard</Link><button type="button" onClick={() => void signOutCurrentUser().catch(() => undefined)} disabled={loading}>Sign out</button></div>
      </details> : <>
        <Link className="login-link" href="/login">Login</Link>
        <Link className="register-link" href="/register">Register</Link>
        <ActionLink href="/dashboard/author/new-submission">Submit Manuscript <span aria-hidden="true">↗</span></ActionLink>
      </>}
    </div>
  </div></header>;
}
