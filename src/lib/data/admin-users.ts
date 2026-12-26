import 'server-only';

import { getFirebaseAdminAuth, getFirebaseAdminFirestore } from '@/lib/firebase/admin';

export type PlatformRole = 'AUTHOR' | 'REVIEWER' | 'EDITOR' | 'ADMIN';
export type AdminManagedUser = {
  uid: string;
  name: string;
  email: string;
  role: PlatformRole;
  emailVerified: boolean;
  disabled: boolean;
  createdAt: string;
  lastSignInAt: string;
};
export type AdminUserPage = { users: AdminManagedUser[]; nextPageToken: string | null };

function platformRole(value: unknown): PlatformRole {
  return value === 'REVIEWER' || value === 'EDITOR' || value === 'ADMIN' ? value : 'AUTHOR';
}

export async function listAdminUsers(pageToken?: string): Promise<AdminUserPage> {
  const authPage = await getFirebaseAdminAuth().listUsers(100, pageToken);
  const firestore = getFirebaseAdminFirestore();
  const profileSnapshots = authPage.users.length
    ? await firestore.getAll(...authPage.users.map((user) => firestore.collection('users').doc(user.uid)))
    : [];

  const users = authPage.users.map((user, index) => {
    const profile = profileSnapshots[index]?.data()?.profile;
    return {
      uid: user.uid,
      name: typeof profile?.name === 'string' ? profile.name : user.displayName || user.email || 'Unnamed user',
      email: user.email || '',
      role: platformRole(user.customClaims?.role),
      emailVerified: user.emailVerified,
      disabled: user.disabled,
      createdAt: user.metadata.creationTime,
      lastSignInAt: user.metadata.lastSignInTime || '',
    } satisfies AdminManagedUser;
  });

  return { users, nextPageToken: authPage.pageToken || null };
}

export async function updateUserPlatformRole(adminId: string, uid: string, role: PlatformRole) {
  if (adminId === uid) return 'CANNOT_CHANGE_SELF' as const;

  const auth = getFirebaseAdminAuth();
  const user = await auth.getUser(uid);
  const firestore = getFirebaseAdminFirestore();
  const profileDocument = firestore.collection('users').doc(uid);
  const profileSnapshot = await profileDocument.get();
  const existingProfile = profileSnapshot.data()?.profile;

  await profileDocument.set({
    profile: {
      ...(existingProfile && typeof existingProfile === 'object' ? existingProfile : {}),
      requestedRole: role,
      roles: role === 'REVIEWER' ? ['reviewer'] : role === 'AUTHOR' ? ['reader'] : [],
      updatedAt: Date.now(),
    },
  }, { merge: true });

  try {
    await auth.setCustomUserClaims(uid, { ...user.customClaims, role });
  } catch (error) {
    if (existingProfile && typeof existingProfile === 'object') {
      await profileDocument.set({ profile: existingProfile }, { merge: true }).catch(() => undefined);
    }
    throw error;
  }

  return 'UPDATED' as const;
}
