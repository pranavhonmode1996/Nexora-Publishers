'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { clearServerSession } from '@/lib/firebase/auth-client';
import { getFirebaseAuth } from '@/lib/firebase/client';

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  signOutCurrentUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      return onAuthStateChanged(getFirebaseAuth(), (currentUser) => {
        setUser(currentUser);
        setLoading(false);
      }, () => {
        setUser(null);
        setLoading(false);
      });
    } catch {
      setUser(null);
      setLoading(false);
      return undefined;
    }
  }, []);

  const signOutCurrentUser = useCallback(async () => {
    try {
      await signOut(getFirebaseAuth());
    } finally {
      await clearServerSession();
      setUser(null);
    }
  }, []);

  const value = useMemo(() => ({ user, loading, signOutCurrentUser }), [user, loading, signOutCurrentUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
