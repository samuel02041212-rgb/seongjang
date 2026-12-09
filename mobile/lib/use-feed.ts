import { useCallback, useEffect, useRef, useState } from 'react';

import { api, errorText, type Post } from '@/lib/api';

let feedVersion = 0;
/** 글을 쓰거나 고치거나 지우면 호출: 다른 화면의 목록이 다시 불러온다. */
export const bumpFeed = () => {
  feedVersion++;
};

/** 커서로 이어 불러오는 글 목록 */
export function useFeed(path: string | null) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loaded = useRef(-1);
  const busy = useRef(false);

  const reload = useCallback(async () => {
    if (!path) return;
    loaded.current = feedVersion;
    setLoading(true);
    try {
      const page = await api<{ posts: Post[]; cursor: string | null }>(path);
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
      const sep = path.includes('?') ? '&' : '?';
      const page = await api<{ posts: Post[]; cursor: string | null }>(`${path}${sep}cursor=${cursor}`);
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

  /** 화면에 돌아왔을 때 글이 바뀌었으면 다시 불러온다. */
  const reloadIfStale = useCallback(() => {
    if (loaded.current !== feedVersion) void reload();
  }, [reload]);

  return { posts, loading, error, reload, more, reloadIfStale };
}
