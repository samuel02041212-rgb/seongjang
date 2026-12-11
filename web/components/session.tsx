"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { api, type Me } from "@/lib/client";

type Session = {
  ready: boolean;
  me: Me | null;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
  /** 홈에서 보고 있는 공동체 */
  communityId: string | null;
  setCommunityId: (id: string) => void;
};

const SessionContext = createContext<Session | null>(null);
const PICKED_KEY = "seongjang.community";

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [picked, setPicked] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setMe(await api<Me>("/api/me"));
    } catch (e) {
      if ((e as { status?: number }).status === 401) setMe(null);
    }
  }, []);

  useEffect(() => {
    api<Me>("/api/me")
      .then(setMe, () => setMe(null))
      .finally(() => {
        setPicked(localStorage.getItem(PICKED_KEY));
        setReady(true);
      });
  }, []);

  const setCommunityId = useCallback((id: string) => {
    localStorage.setItem(PICKED_KEY, id);
    setPicked(id);
  }, []);

  const signOut = useCallback(async () => {
    await api("/api/auth/logout", "POST").catch(() => {});
    localStorage.removeItem(PICKED_KEY);
    setMe(null);
    setPicked(null);
  }, []);

  // 고른 공동체가 없거나 더 이상 멤버가 아니면 메인 공동체
  const communityId =
    me?.communities.find((c) => c.id === picked)?.id ?? me?.mainCommunityId ?? me?.communities[0]?.id ?? null;

  const value = useMemo(
    () => ({ ready, me, refresh, signOut, communityId, setCommunityId }),
    [ready, me, refresh, signOut, communityId, setCommunityId],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession requires SessionProvider");
  return ctx;
}

/** 로그인이 확인된 화면에서만 쓴다. */
export function useMe() {
  const { me } = useSession();
  if (!me) throw new Error("로그인이 필요합니다.");
  return me;
}
