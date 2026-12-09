import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { apiFetch } from '@/lib/api';
import { getAccessToken, setAccessToken } from '@/lib/auth-store';

export type AuthUser = {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  isAdmin: boolean;
  registrationApproved: boolean;
  profileComplete: boolean;
};

type AuthState = {
  ready: boolean;
  user: AuthUser | null;
  signInWithToken: (token: string, user: AuthUser) => Promise<void>;
  signOut: () => Promise<void>;
  refreshMe: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);

  const refreshMe = useCallback(async () => {
    const token = await getAccessToken();
    if (!token) {
      setUser(null);
      return;
    }
    try {
      const me = await apiFetch<{
        id: string;
        name: string | null;
        email?: string;
        image: string | null;
        registrationApproved?: boolean;
        church?: string;
        gender?: string | null;
        birthDate?: string | null;
        role?: string;
      }>('/api/me');
      setUser({
        id: me.id,
        name: me.name,
        email: me.email ?? '',
        image: me.image,
        isAdmin: me.role === 'admin',
        registrationApproved: Boolean(me.registrationApproved),
        profileComplete: Boolean(
          me.gender && me.birthDate && (me.church?.trim() ?? ''),
        ),
      });
    } catch {
      await setAccessToken(null);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      await refreshMe();
      setReady(true);
    })();
  }, [refreshMe]);

  const signInWithToken = useCallback(
    async (token: string, nextUser: AuthUser) => {
      await setAccessToken(token);
      setUser(nextUser);
    },
    [],
  );

  const signOut = useCallback(async () => {
    await setAccessToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ ready, user, signInWithToken, signOut, refreshMe }),
    [ready, user, signInWithToken, signOut, refreshMe],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth requires AuthProvider');
  return ctx;
}
