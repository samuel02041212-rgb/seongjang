import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { api, loadToken, saveToken, type Me } from '@/lib/api';
import { currentPushToken, registerPush } from '@/lib/push';

type Session = {
  ready: boolean;
  me: Me | null;
  refresh: () => Promise<void>;
  signIn: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** 홈에서 보고 있는 공동체 */
  communityId: string | null;
  setCommunityId: (id: string) => void;
};

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [picked, setCommunityId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setMe(await api<Me>('/api/me'));
    } catch (e) {
      if ((e as { status?: number }).status === 401) {
        await saveToken(null);
        setMe(null);
      }
    }
  }, []);

  useEffect(() => {
    void (async () => {
      if (await loadToken()) {
        await refresh();
        void registerPush();
      }
      setReady(true);
    })();
  }, [refresh]);

  const signIn = useCallback(
    async (token: string) => {
      await saveToken(token);
      await refresh();
      void registerPush();
    },
    [refresh],
  );

  const signOut = useCallback(async () => {
    await api('/api/auth/logout', 'POST', { pushToken: currentPushToken() }).catch(() => {});
    await saveToken(null);
    setMe(null);
    setCommunityId(null);
  }, []);

  // 고른 공동체가 없거나 더 이상 멤버가 아니면 메인 공동체
  const communityId =
    me?.communities.find((c) => c.id === picked)?.id ?? me?.mainCommunityId ?? me?.communities[0]?.id ?? null;

  const value = useMemo(
    () => ({ ready, me, refresh, signIn, signOut, communityId, setCommunityId }),
    [ready, me, refresh, signIn, signOut, communityId],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession requires SessionProvider');
  return ctx;
}

/** 로그인한 화면에서만 쓴다. */
export function useMe() {
  const { me } = useSession();
  if (!me) throw new Error('로그인이 필요합니다.');
  return me;
}
