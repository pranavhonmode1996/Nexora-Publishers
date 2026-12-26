'use client';

import { useMemo, useState } from 'react';
import type { AdminManagedUser, PlatformRole } from '@/lib/data/admin-users';
import './AdminUserManager.scss';

const roleOptions: PlatformRole[] = ['AUTHOR', 'REVIEWER', 'EDITOR', 'ADMIN'];

function displayDate(value: string) {
  if (!value) return 'Never';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown' : new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
}

export function AdminUserManager({ initialUsers, initialPageToken, currentAdminId }: {
  initialUsers: AdminManagedUser[];
  initialPageToken: string | null;
  currentAdminId: string;
}) {
  const [users, setUsers] = useState(initialUsers);
  const [nextPageToken, setNextPageToken] = useState(initialPageToken);
  const [query, setQuery] = useState('');
  const [roleDrafts, setRoleDrafts] = useState<Record<string, PlatformRole>>({});
  const [busyId, setBusyId] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);
  const [notice, setNotice] = useState('');
  const [noticeIsError, setNoticeIsError] = useState(false);
  const visibleUsers = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return users;
    return users.filter((user) => `${user.name} ${user.email} ${user.uid}`.toLowerCase().includes(normalized));
  }, [query, users]);

  const updateRole = async (user: AdminManagedUser) => {
    const role = roleDrafts[user.uid] ?? user.role;
    if (role === user.role || busyId) return;
    setBusyId(user.uid);
    setNotice('');
    try {
      const response = await fetch(`/api/admin/users/${encodeURIComponent(user.uid)}/role`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ role }),
      });
      const result = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(result?.error || 'Could not update this user role.');
      setUsers((current) => current.map((item) => item.uid === user.uid ? { ...item, role } : item));
      setRoleDrafts((current) => { const next = { ...current }; delete next[user.uid]; return next; });
      setNotice(`Role updated for ${user.email || user.name}. They must sign in again for the new access to take effect.`);
      setNoticeIsError(false);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not update this user role.');
      setNoticeIsError(true);
    } finally {
      setBusyId('');
    }
  };

  const loadMore = async () => {
    if (!nextPageToken || loadingMore) return;
    setLoadingMore(true);
    setNotice('');
    try {
      const response = await fetch(`/api/admin/users?pageToken=${encodeURIComponent(nextPageToken)}`, { cache: 'no-store' });
      const result = await response.json().catch(() => null) as { users?: AdminManagedUser[]; nextPageToken?: string | null; error?: string } | null;
      if (!response.ok || !result?.users) throw new Error(result?.error || 'Could not load more Firebase users.');
      setUsers((current) => [...current, ...result.users!]);
      setNextPageToken(result.nextPageToken ?? null);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not load more Firebase users.');
      setNoticeIsError(true);
    } finally {
      setLoadingMore(false);
    }
  };

  return <section className="admin-user-manager" aria-labelledby="admin-user-manager-title">
    <div className="admin-user-manager__heading"><div><h2 id="admin-user-manager-title">Firebase accounts</h2><p>Search loaded accounts and update platform roles.</p></div><label><span className="visually-hidden">Search loaded users by name, email, or user ID</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search loaded users" /></label></div>
    {notice && <p className={`admin-user-manager__notice${noticeIsError ? ' is-error' : ''}`} role={noticeIsError ? 'alert' : 'status'}>{notice}</p>}
    <div className="admin-user-manager__table-wrap"><table><caption className="visually-hidden">Firebase Authentication accounts and current platform roles</caption><thead><tr><th scope="col">User</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Email verified</th><th scope="col">Last sign-in</th><th scope="col">Action</th></tr></thead><tbody>
      {visibleUsers.map((user) => {
        const draftRole = roleDrafts[user.uid] ?? user.role;
        const isSelf = user.uid === currentAdminId;
        return <tr key={user.uid}>
          <th scope="row"><strong>{user.name}</strong><small>{user.uid}</small></th>
          <td>{user.email || 'No email'}</td>
          <td><label><span className="visually-hidden">Platform role for {user.name}</span><select value={draftRole} disabled={isSelf || busyId === user.uid} onChange={(event) => setRoleDrafts((current) => ({ ...current, [user.uid]: event.target.value as PlatformRole }))}>{roleOptions.map((role) => <option key={role} value={role}>{role}</option>)}</select></label>{isSelf && <small className="admin-user-manager__self-note">Current admin</small>}</td>
          <td><span className={`admin-user-manager__verified${user.emailVerified ? ' is-verified' : ''}`}>{user.emailVerified ? 'Verified' : 'Unverified'}</span>{user.disabled && <small className="admin-user-manager__disabled">Disabled</small>}</td>
          <td>{displayDate(user.lastSignInAt)}</td>
          <td><button type="button" disabled={isSelf || busyId === user.uid || draftRole === user.role} onClick={() => void updateRole(user)}>{busyId === user.uid ? 'Saving…' : 'Save role'}</button></td>
        </tr>;
      })}
    </tbody></table></div>
    {!visibleUsers.length && <p className="admin-user-manager__empty">{users.length ? 'No loaded accounts match this search.' : 'No Firebase accounts were found.'}</p>}
    {nextPageToken && <button className="admin-user-manager__load-more" type="button" disabled={loadingMore} onClick={() => void loadMore()}>{loadingMore ? 'Loading…' : 'Load more users'}</button>}
  </section>;
}
