import type { Metadata } from 'next';
import { AuthorDashboard } from '@/components/author-dashboard/AuthorDashboard';
import {
  getActivityTimeline,
  formatRelativeTime,
  getAuthorMembership,
  getAuthorNotifications,
  getAuthorProfile,
  getAuthorStats,
  getAuthorTasks,
  getRecentSubmissions,
  getUnreadCount,
} from '@/lib/data/author';
import { requireRole } from '@/lib/firebase/session';

export const metadata: Metadata = { title: 'Author Dashboard — Scholara', description: 'Track manuscripts, review author tasks, and manage your membership.' };

export default async function AuthorDashboardPage() {
  const session = await requireRole('AUTHOR');
  const userId = session.uid;
  const [profile, stats, submissions, notifications, unreadCount, activity, membership, tasks] = await Promise.all([
    getAuthorProfile(userId),
    getAuthorStats(userId),
    getRecentSubmissions(userId, 5),
    getAuthorNotifications(userId, 8),
    getUnreadCount(userId),
    getActivityTimeline(userId, 10),
    getAuthorMembership(userId),
    getAuthorTasks(userId),
  ]);
  const membershipView = membership ? {
    ...membership,
    daysRemaining: Math.max(0, Math.ceil((membership.expiresAt - Date.now()) / (24 * 60 * 60 * 1000))),
  } : null;

  return <AuthorDashboard
    userName={profile.name || session.name || session.email || 'Author'}
    userAvatar={profile.avatarUrl || session.picture || ''}
    stats={stats}
    submissions={submissions.map((item) => ({ ...item, updatedLabel: formatRelativeTime(item.updatedAt) }))}
    notifications={notifications}
    unreadCount={unreadCount}
    activity={activity.map((event) => ({ ...event, createdLabel: formatRelativeTime(event.createdAt) }))}
    membership={membershipView}
    tasks={tasks}
  />;
}
