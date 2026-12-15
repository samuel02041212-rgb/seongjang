"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { FEED_EVENT } from "@/components/post-modal";
import { api, errorText, type Page, type Post } from "@/lib/client";

/** 커서로 이어 불러오는 글 목록. path가 null이면 아무것도 안 한다. */
export function useFeed(path: string | null) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  const reload = useCallback(async () => {
    if (!path) return;
    try {
      const page = await api<Page>(path);
      setPosts(page.posts);
      setCursor(page.cursor);
      setError(null);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, [path]);

  const more = useCallback(async () => {
    if (!path || !cursor || busy.current) return;
    busy.current = true;
    try {
      const page = await api<Page>(`${path}${path.includes("?") ? "&" : "?"}cursor=${cursor}`);
      setPosts((p) => [...p, ...page.posts]);
      setCursor(page.cursor);
    } catch {
      // 다음 스크롤 때 다시 시도
    } finally {
      busy.current = false;
    }
  }, [path, cursor]);

  useEffect(() => {
    void reload();
  }, [reload]);

  // 팝업에서 글이 바뀌거나 지워지면 목록에 반영
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ id: string; post: Post | null } | undefined>).detail;
      if (!d) return void reload();
      setPosts((ps) => (d.post ? ps.map((p) => (p.id === d.id ? d.post! : p)) : ps.filter((p) => p.id !== d.id)));
    };
    window.addEventListener(FEED_EVENT, on);
    return () => window.removeEventListener(FEED_EVENT, on);
  }, [reload]);

  // 목록 끝(sentinel을 붙인 요소)이 보이면 다음 페이지
  const [end, sentinel] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (!end || !cursor) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && void more(), { rootMargin: "600px" });
    io.observe(end);
    return () => io.disconnect();
  }, [end, cursor, more]);

  return { posts, setPosts, loading, error, reload, sentinel };
}
